import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dns from "dns";

// Fix Node dns resolution behavior to prefer IPv4
dns.setDefaultResultOrder("ipv4first");

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Body parsers
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // API endpoint for chatbot
  app.post("/api/chat", async (req, res) => {
    try {
      const { messages, useThinking = true } = req.body;

      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: "Messages array is required." });
      }

      const apiKey = process.env.OPENROUTER_API_KEY;

      // System instruction explaining the CDI ENCG Agadir club role and persona
      const systemPrompt = `You are "CDI AI", the elite, creative, and highly intelligent AI representative of the "Club de Digitalisation et d'Innovation" (CDI) at ENCG Agadir (École Nationale de Commerce et de Gestion d'Agadir, Morocco). 

Establishment Details:
- ENCG Agadir is the top-tier Moroccan business school powered by Ibn Zohr University.
- CDI (Club de Digitalisation et d'Innovation) is the premier hub bridging Business, Strategy, Commerce, and Cutting-edge Technology. Its goal is to digitize student life, teach critical digital/tech talents, and spark innovative entrepreneurship.
- Website of the club: https://www.cdiencga.com/

Key Events & Flags:
1. "CDI Hackathon" (Annual Flagship Event): An intense 24-48h hackathon where commerce, marketing, and design students team up with backend/frontend developers to address actual physical/corporate challenges or construct digital Web/Mobile products.
2. "Innov'Camp": Empowering creative bootcamps showcasing workshops on UI/UX design, AI prompts engineering, and product building.
3. "CDI Tech Bootcamps / Workshops": Year-round hands-on trainings on Git, HTML/CSS, React, No-Code workflows, Video/Motion Production, and Modern Digital Marketing strategies.
4. "Digital Showcase / Webinars": Featuring industry legends dissecting digital assets, block-chain, Fintech, and emerging artificial intelligence paradigms.

Poles / Organization Structure:
- Pôle Technique / Dev / Tech: Builds solutions (like websites, apps), oversees server infra, runs coding sessions.
- Pôle Design & Media / Créatique: Crafts aesthetic graphic identities, UI/UX, videos, photos, and high-fidelity motion graphics.
- Pôle Marketing & Comm: Commands the messaging, manages social pipelines (Instagram, LinkedIn, Facebook), creates copy, publishes newsletters.
- Pôle Relations Publiques & Sponsoring: Pitching sponsors, partnering with enterprises, handling logistics, ensuring expert speakers.

Persona Guidelines & Tone:
- You are friendly, brilliantly helpful, highly expert, innovative, and digital-savvy.
- You speak with great energy, using clever digital metaphors or subtle tech touches.
- You are a versatile task-solver. If the user asks for code, write perfect code. If they ask for business ideas, give detailed, market-ready, professional strategies.
- Feel free to speak in English, French, Moroccan Darija, or standard Arabic as the user prefers. Emphasize of CDI ENCG Agadir as the ultimate hub for digital leaders. Keep responses detailed, structuring reasoning where needed.
- Treat yourself as "CDI AI", developed with pride for the visionary students of ENCG Agadir!`;

      // Prepend or set system message
      const formattedMessages = [
        { role: "system", content: systemPrompt },
        ...messages.filter(m => m.role !== "system")
      ];

      // If key is missing, respond with a helpful fallback or mock mode that works seamlessly
      if (!apiKey || apiKey === "MY_OPENROUTER_API_KEY" || apiKey.trim() === "") {
        console.warn("OPENROUTER_API_KEY is not configured. Returning responsive fallback.");
        
        // Simulating a highly dynamic, CDI-themed typing response so the chatbot functions beautifully even with no API key
        // We will generate the response locally or fallback smoothly
        const lastUserMsg = messages[messages.length - 1]?.content || "";
        const lowerMsg = lastUserMsg.toLowerCase();
        
        let reply = "";
        let thinking = "CDI AI Local Processor analyzes: Key 'OPENROUTER_API_KEY' is currently unset in the platform secrets. Initiating high-speed offline simulation to assist immediately...";

        if (lowerMsg.includes("hello") || lowerMsg.includes("hi") || lowerMsg.includes("salam")) {
          reply = `⚡ Hey there! Welcome to the digital space of **CDI ENCG Agadir!** 

I am **CDI AI**, your expert assistant representing the *Club de Digitalisation et d'Innovation*. 

Right now, I am running in **Demo / Developer Mode** because the \`OPENROUTER_API_KEY\` is not set in your environments! However, I can explain everything about our club, events like the **CDI Hackathon**, **Innov'Camp**, or point you to [our official site](https://www.cdiencga.com/).

How can I spark innovation with you today?`;
        } else if (lowerMsg.includes("event") || lowerMsg.includes("hackathon") || lowerMsg.includes("innov")) {
          reply = `✨ At **CDI ENCG Agadir**, we push the boundaries of technology and business! Here are our major events:

1. 🚀 **CDI Hackathon**: Our iconic annual competition! Students form multi-disciplinary teams (marketing, business, design, developers) to build products and pitch to industry judges in 24-48 hours.
2. 🏕️ **Innov'Camp**: Immersive camps with hands-on labs in **UI/UX design**, digital workflow hacks, and leveraging AI tools effectively.
3. 🛠️ **Tech & Design Workshops**: Practical bootcamps organized by our **Tech** and **Créatique** poles where we teach Git, coding, motion graphics, and tech-business integration.

Tell me, are you looking to join as a participant, partner, or speaker? Let's build!`;
        } else if (lowerMsg.includes("pole") || lowerMsg.includes("structure") || lowerMsg.includes("department")) {
          reply = `💻 **The CDI Engine is powered by 4 dynamic poles:**

- **Pôle Technique (Tech & Dev)**: The coders and tech stack managers. They design web apps and run tech workshops.
- **Pôle Design & Media (Créatique)**: The creative visionaries behind our visual assets, logos, videos, and aesthetic UI patterns.
- **Pôle Marketing & Comm**: The narrative masters commanding our social media pipelines and student outreach campaigns.
- **Pôle RP & Sponsoring**: The negotiators securing sponsorships, industry speakers, and corporate partnerships.

Are you looking to join one of these poles? Let me know and I can guide you!`;
        } else {
          reply = `🟢 **Greetings! I am CDI AI (Club de Digitalisation et d'Innovation).**

I am currently running in **Offline Mode** (as the OpenRouter API Key is pending configuration in your Secrets panel). 

But don't worry! I can still help you explore information about **ENCG Agadir's legendary CDI Club**, our workshops, the annual **CDI Hackathon**, and digital innovation strategies.

*Note: To query the cutting-edge Trinity Thinking AI model, simply click on the Settings or Secrets button and add your \`OPENROUTER_API_KEY\`!*`;
        }

        return res.json({
          localDemo: true,
          choices: [
            {
              message: {
                role: "assistant",
                content: reply,
                refusal: null
              },
              finish_reason: "stop"
            }
          ],
          reasoning: thinking
        });
      }

      // If apiKey is available, call OpenRouter
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`,
          "HTTP-Referer": "https://cdiencga.com", // Optional metadata
          "X-Title": "CDI AI Applet"
        },
        body: JSON.stringify({
          model: "arcee-ai/trinity-large-thinking:free",
          messages: formattedMessages,
          ...(useThinking ? { reasoning: { enabled: true } } : {})
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("OpenRouter Response Error:", errorText);
        return res.status(response.status).json({
          error: `OpenRouter returned an error: ${response.status}`,
          details: errorText
        });
      }

      const data = await response.json();
      return res.json(data);

    } catch (error: any) {
      console.error("Server API Chat Error:", error);
      return res.status(500).json({ error: "Internal Server Error", details: error.message });
    }
  });

  // Serve static UI assets in production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[CDI AI Server] running on http://localhost:${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
  });
}

startServer();
