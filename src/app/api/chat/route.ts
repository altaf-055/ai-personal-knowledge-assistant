import { createClient } from "@/lib/supabase/server";
import { retrieveContext, formatContext } from "@/lib/rag";
import { buildSystemPrompt } from "@/lib/ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { streamText } from "ai";

/**
 * Resolves the active chat language model:
 * 1. OpenRouter (when OPENAI_API_KEY starts with 'sk-or-') — verified fast free models.
 * 2. OpenAI (when OPENAI_API_KEY is standard).
 * 3. Google Gemini (when GEMINI_API_KEY is configured and working).
 */
function getChatModel() {
  const openAiKey = process.env.OPENAI_API_KEY;
  const geminiKey =
    process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  const providerPref = process.env.CHAT_PROVIDER?.toLowerCase();

  // 1. Prioritize OpenRouter when OpenRouter key is configured
  if (openAiKey?.startsWith("sk-or-") && providerPref !== "gemini") {
    const openrouter = createOpenRouter({ apiKey: openAiKey });
    const primaryModel =
      process.env.OPENROUTER_MODEL ||
      process.env.CHAT_MODEL ||
      "nvidia/nemotron-3.5-lightning:free";

    // Auto-fallback list: If primary model is busy/rate-limited upstream,
    // OpenRouter automatically routes to the next free model seamlessly.
    const fallbackList = [
      primaryModel,
      "liquid/lfm-2.5-2.6b:free",
      "nvidia/nemotron-3.5-lightning:free",
    ].filter((m, idx, self) => self.indexOf(m) === idx);

    return openrouter.chat(primaryModel, {
      models: fallbackList,
    });
  }

  // 2. OpenAI standard API
  if (openAiKey && !openAiKey.startsWith("sk-or-") && providerPref !== "gemini") {
    const openai = createOpenAI({ apiKey: openAiKey });
    const modelName = process.env.CHAT_MODEL || "gpt-4o-mini";
    return openai(modelName);
  }

  // 3. Google Gemini
  if (geminiKey) {
    const google = createGoogleGenerativeAI({ apiKey: geminiKey });
    const modelName =
      process.env.GEMINI_CHAT_MODEL ||
      process.env.CHAT_MODEL ||
      "gemini-1.5-flash";
    return google(modelName);
  }

  // 4. Fallback if OpenRouter was skipped
  if (openAiKey) {
    const openrouter = createOpenRouter({ apiKey: openAiKey });
    return openrouter.chat("liquid/lfm-2.5-2.6b:free");
  }

  throw new Error(
    "No chat model API key found. Please add OPENAI_API_KEY or GEMINI_API_KEY to your .env.local file."
  );
}

/**
 * POST /api/chat
 * Handles incoming chat messages:
 * 1. Authenticates the user session
 * 2. Finds or creates the active conversation
 * 3. Retrieves relevant context from knowledge documents using vector search
 * 4. Streams the AI response back to the client using Vercel AI SDK
 * 5. Persists the conversation and message history to Supabase
 */
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return new Response("Unauthorized", { status: 401 });
    }

    const { message, conversationId } = await request.json();

    if (!message || typeof message !== "string") {
      return new Response("Message is required", { status: 400 });
    }

    // Get or create conversation
    let activeConversationId = conversationId;

    if (!activeConversationId) {
      // Create a new conversation with the first few words as title
      const title =
        message.length > 50 ? message.substring(0, 50) + "..." : message;
      const { data: conversation, error: convError } = await supabase
        .from("conversations")
        .insert({ user_id: user.id, title })
        .select()
        .single();

      if (convError) {
        console.error("Error creating conversation:", convError);
        return new Response("Failed to create conversation", { status: 500 });
      }

      activeConversationId = conversation.id;
    }

    // Save the user message
    await supabase.from("messages").insert({
      conversation_id: activeConversationId,
      role: "user",
      content: message,
    });

    // Retrieve relevant context from the knowledge base & list of user docs
    const [contexts, { data: userDocs }] = await Promise.all([
      retrieveContext(message, user.id),
      supabase
        .from("documents")
        .select("name, created_at")
        .eq("user_id", user.id),
    ]);

    const formattedContext = formatContext(contexts);
    const systemPrompt = buildSystemPrompt(formattedContext, userDocs || []);

    console.log(
      `[Diagnostics:Chat] Conv: ${activeConversationId} | Chunks Retrieved: ${contexts.length} | User Docs: ${userDocs?.length ?? 0}`
    );

    // Fetch conversation history: retrieve the latest 10 messages, then reverse to chronological order
    const { data: history } = await supabase
      .from("messages")
      .select("role, content")
      .eq("conversation_id", activeConversationId)
      .order("created_at", { ascending: false })
      .limit(10);

    const messages = (history || [])
      .reverse()
      .map((msg) => ({
        role: msg.role as "user" | "assistant",
        content: msg.content,
      }));

    // Stream the AI response
    const result = streamText({
      model: getChatModel(),
      system: systemPrompt,
      messages,
      onError: (err) => {
        console.error("[Diagnostics:Chat] Stream error:", err);
      },
      onFinish: async ({ text }) => {
        if (!text || text.trim().length === 0) return;

        // Save the assistant response
        await supabase.from("messages").insert({
          conversation_id: activeConversationId,
          role: "assistant",
          content: text,
        });

        // Update conversation timestamp
        await supabase
          .from("conversations")
          .update({ updated_at: new Date().toISOString() })
          .eq("id", activeConversationId);
      },
    });

    return result.toTextStreamResponse({
      headers: {
        "X-Conversation-Id": activeConversationId,
        "X-Chunks-Retrieved": String(contexts.length),
      },
    });
  } catch (error) {
    console.error("Chat error:", error);
    return new Response("Internal server error", { status: 500 });
  }
}
