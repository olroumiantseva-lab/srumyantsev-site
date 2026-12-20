export type AnalyzeInput = {
  kind: "document" | "letter";
  text: string;
  images: string[]; // data:image/...;base64,...
  userContext: string;
};

export type DocumentPreview = {
  title: string;
  summary: string;
  risks_count: number;
  actions_count: number;
};

export type DocumentFull = {
  title: string;
  summary: string;
  plain_points: string[];
  deadlines: string[];
  amounts: string[];
  risks: string[];
  next_steps: string[];
  uncertainties: string[];
};

export type LetterPreview = {
  subject: string;
  opening: string;
  arguments_count: number;
  checks_count: number;
};

export type LetterFull = {
  subject: string;
  body: string;
  attachments: string[];
  checks_before_send: string[];
  sending_steps: string[];
};

const OPENAI_URL = "https://api.openai.com/v1/responses";

function buildUserContent(input: AnalyzeInput, extraPrompt: string) {
  const parts: Array<Record<string, unknown>> = [
    {
      type: "input_text",
      text: [
        extraPrompt,
        input.userContext ? `Контекст пользователя: ${input.userContext}` : "",
        input.text ? `Текст документа / ситуации:\n${input.text}` : "",
      ]
        .filter(Boolean)
        .join("\n\n"),
    },
  ];
  for (const img of input.images.slice(0, 10)) {
    if (typeof img === "string" && img.startsWith("data:image/")) {
      parts.push({ type: "input_image", image_url: img });
    }
  }
  return parts;
}

async function callOpenAIJson<T>(
  apiKey: string,
  model: string,
  instructions: string,
  content: Array<Record<string, unknown>>,
): Promise<T> {
  const response = await fetch(OPENAI_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      instructions,
      input: [{ role: "user", content }],
      text: { format: { type: "json_object" } },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`OPENAI_HTTP_${response.status}: ${errText.slice(0, 200)}`);
  }

  const data = (await response.json()) as {
    output_text?: string;
    output?: Array<{ content?: Array<{ text?: string }> }>;
  };

  const rawText =
    data.output_text ||
    data.output?.flatMap((o) => o.content ?? []).map((c) => c.text ?? "").join("") ||
    "";

  if (!rawText) throw new Error("OPENAI_EMPTY_RESPONSE");
  return JSON.parse(rawText) as T;
}

export async function runDocumentAnalysis(
  apiKey: string,
  model: string,
  input: AnalyzeInput,
): Promise<{ preview: DocumentPreview; full: DocumentFull }> {
  const instructions = [
    "Ты помогаешь обычному человеку 45+ разобраться в документе или фото с телефона.",
    "Пиши простым, спокойным русским языком без канцелярита.",
    "Не выдумывай факты, суммы, даты и статьи закона, которых нет во входных данных.",
    "Если фото нечёткое или данных не хватает — честно укажи это в uncertainties.",
    "Верни строгий JSON с полями: title (строка), summary (2-3 коротких предложения сути для превью),",
    "plain_points (массив строк), deadlines (массив строк), amounts (массив строк),",
    "risks (массив строк), next_steps (массив строк), uncertainties (массив строк).",
  ].join(" ");

  const full = await callOpenAIJson<DocumentFull>(
    apiKey,
    model,
    instructions,
    buildUserContent(input, "Разбери этот документ / фотографии документа. Верни ответ в формате json."),
  );

  const summaryText = Array.isArray(full.summary)
    ? full.summary.join(" ")
    : String(full.summary || "Документ обработан.");
  full.summary = summaryText;

  const preview: DocumentPreview = {
    title: full.title || "Разбор документа",
    summary: summaryText,
    risks_count: Array.isArray(full.risks) ? full.risks.length : 0,
    actions_count: Array.isArray(full.next_steps) ? full.next_steps.length : 0,
  };

  return { preview, full };
}

export async function runLetterDraft(
  apiKey: string,
  model: string,
  input: AnalyzeInput,
): Promise<{ preview: LetterPreview; full: LetterFull }> {
  const instructions = [
    "Ты помогаешь человеку 45+ составить спокойное, грамотное, твёрдое деловое письмо, претензию или обращение.",
    "Не придумывай даты, суммы, номера договоров или статьи закона, если их нет во входных данных (ставь [уточнить]).",
    "Верни строгий JSON с полями: subject (тема письма), opening (первые 2-3 предложения начала письма для превью),",
    "body (полный готовый текст письма), attachments (массив строк: что приложить),",
    "checks_before_send (массив строк: что перепроверить перед отправкой), sending_steps (массив строк: как отправить и зафиксировать).",
  ].join(" ");

  const raw = await callOpenAIJson<LetterFull & { opening?: string }>(
    apiKey,
    model,
    instructions,
    buildUserContent(input, "Подготовь проект письма по этим материалам и описанию. Верни ответ в формате json."),
  );

  const body = raw.body || "";
  const opening =
    raw.opening ||
    body
      .split(/(?<=[.!?])\s+/)
      .slice(0, 3)
      .join(" ")
      .slice(0, 350);

  const preview: LetterPreview = {
    subject: raw.subject || "Проект обращения",
    opening,
    arguments_count: Math.max(2, Math.min(6, body.split("\n\n").length)),
    checks_count: Array.isArray(raw.checks_before_send) ? raw.checks_before_send.length : 3,
  };

  const full: LetterFull = {
    subject: raw.subject || "Проект обращения",
    body,
    attachments: Array.isArray(raw.attachments) ? raw.attachments : [],
    checks_before_send: Array.isArray(raw.checks_before_send) ? raw.checks_before_send : [],
    sending_steps: Array.isArray(raw.sending_steps) ? raw.sending_steps : [],
  };

  return { preview, full };
}
