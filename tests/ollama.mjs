// Test-only OpenAI wire adapter. Local Mistral sometimes narrates a tool call.
// Constrain selection to the actual runtime catalog and request one read per network.
export async function structuredOllama(page) {
  await page.route(
    "http://127.0.0.1:11479/v1/chat/completions",
    async (route) => {
      const { messages, tools, model } = route.request().postDataJSON();
      const names = tools.map((t) => t.function.name);
      const user = messages.findLast((m) => m.role === "user").content;
      const last = messages.at(-1);
      const done = last.role === "tool";
      const format = done
        ? undefined
        : {
            type: "object",
            properties: { name: { type: "string", enum: names } },
            required: ["name"],
          };
      const prompt = done
        ? "Return the exact source id, revision and entrance from this tool result. No other words. " +
          last.content
        : "Select the function requested by the user. Return JSON containing name. Available: " +
          names.join(", ") +
          ". User: " +
          user;
      const response = await fetch("http://127.0.0.1:11479/api/generate", {
        method: "POST",
        body: JSON.stringify({
          model,
          prompt,
          stream: false,
          format,
          options: { temperature: 0, num_predict: 110 },
        }),
      });
      const { response: text } = await response.json();
      let delta = { content: text };
      if (!done) {
        const { name } = JSON.parse(text);
        const schema = tools.find((t) => t.function.name === name).function
          .parameters;
        const args = schema.properties.request
          ? { request: user.split("request: ").at(-1) }
          : {};
        delta = {
          tool_calls: [
            {
              index: 0,
              id: crypto.randomUUID(),
              type: "function",
              function: { name, arguments: JSON.stringify(args) },
            },
          ],
        };
      }
      console.log("Local model:", text.slice(0, 125));
      const data = {
        model,
        choices: [
          { index: 0, delta, finish_reason: done ? "stop" : "tool_calls" },
        ],
      };
      await route.fulfill({
        contentType: "text/event-stream",
        body: "data: " + JSON.stringify(data) + "\n\ndata: [DONE]\n\n",
      });
    },
  );
}
