export type AnalyzeFile = {
  filename: string;
  fileData: string; // data:application/pdf;base64,...
};

export type AnalyzeInput = {
  kind: "document" | "letter";
  text: string;
  images: string[]; // data:image/...;base64,...
  files?: AnalyzeFile[];
  userContext: string;
};

export type DocumentPreview = {
  title: string;
  summary: string;
  risks_count: number;
  actions_count: number;
  deadlines_count: number;
  amounts_count: number;
};

export type DocumentFull = {
  document_type?: string;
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
  key_points: string[];
  missing_info: string[];
  arguments_count: number;
  checks_count: number;
};

export type LetterFull = {
  subject: string;
  key_points?: string[];
  missing_info?: string[];
  body: string;
  attachments: string[];
  checks_before_send: string[];
  sending_steps: string[];
};

const OPENAI_URL = "https://api.openai.com/v1/responses";

const DOCUMENT_RESULT_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: [
    "document_type",
    "title",
    "summary",
    "plain_points",
    "deadlines",
    "amounts",
    "risks",
    "next_steps",
    "uncertainties",
  ],
  properties: {
    document_type: {
      type: "string",
      enum: ["bill", "notice", "contract", "letter", "medical", "bank", "instruction", "other"],
    },
    title: { type: "string", minLength: 1 },
    summary: { type: "string", minLength: 1 },
    plain_points: { type: "array", items: { type: "string" } },
    deadlines: { type: "array", items: { type: "string" } },
    amounts: { type: "array", items: { type: "string" } },
    risks: { type: "array", items: { type: "string" } },
    next_steps: { type: "array", items: { type: "string" } },
    uncertainties: { type: "array", items: { type: "string" } },
  },
};

const LETTER_RESULT_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: [
    "subject",
    "opening",
    "key_points",
    "missing_info",
    "body",
    "attachments",
    "checks_before_send",
    "sending_steps",
  ],
  properties: {
    subject: { type: "string", minLength: 1 },
    opening: { type: "string", minLength: 1 },
    key_points: { type: "array", items: { type: "string" } },
    missing_info: { type: "array", items: { type: "string" } },
    body: { type: "string", minLength: 1 },
    attachments: { type: "array", items: { type: "string" } },
    checks_before_send: { type: "array", items: { type: "string" } },
    sending_steps: { type: "array", items: { type: "string" } },
  },
};

const GOAL_INSTRUCTIONS: Record<string, string> = {
  plain: "Главный акцент в summary: простым человеческим языком объясни, что это за бумага, от кого она, какие суммы и сроки в ней указаны.",
  wants: "Главный акцент в summary: прямо ответь, кто, чего именно от человека хочет или требует, какую сумму или действие ждёт и к какому сроку.",
  actions: "Главный акцент в summary: назови главное действие или проверку, с которой стоит начать прямо сейчас, с учётом точных сумм и сроков из текста.",
  attention: "Главный акцент в summary: сразу выдели самый важный риск, спорное место, пеню или скрытое условие, которое нельзя пропустить, с точными цифрами.",
};

function extractGoalHint(userContext: string): string {
  const match = userContext.match(/Фокус:\s*(plain|wants|actions|attention)/i);
  const code = match ? match[1].toLowerCase() : "plain";
  return GOAL_INSTRUCTIONS[code] || GOAL_INSTRUCTIONS.plain;
}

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
  for (const file of (input.files || []).slice(0, 3)) {
    if (file && typeof file.fileData === "string" && file.fileData.startsWith("data:application/pdf;base64,")) {
      parts.push({
        type: "input_file",
        filename: file.filename || "document.pdf",
        file_data: file.fileData,
      });
    }
  }
  return parts;
}

async function callOpenAIJson<T>(
  apiKey: string,
  model: string,
  instructions: string,
  content: Array<Record<string, unknown>>,
  schemaDef?: { name: string; schema: Record<string, unknown> },
): Promise<T> {
  const textFormat = schemaDef
    ? {
        format: {
          type: "json_schema",
          name: schemaDef.name,
          strict: true,
          schema: schemaDef.schema,
        },
      }
    : { format: { type: "json_object" } };

  const response = await fetch(OPENAI_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      store: false,
      instructions,
      input: [{ role: "user", content }],
      text: textFormat,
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
  const goalHint = extractGoalHint(input.userContext);
  const instructions = [
    "Ты помогаешь человеку 45+ спокойно и точно разобраться в документе или фото с телефона.",
    "Пиши простым русским языком, короткими понятными фразами, без канцелярита и сложных юридических штампов.",
    "Не выдумывай факты, суммы, даты, реквизиты и статьи закона, которых нет во входных данных.",
    "Если фото нечёткое, часть текста обрезана или не хватает оснований (расчёта, договора, показаний, реквизитов) - прямо перечисли это в uncertainties.",
    goalHint,
    "В summary (2-3 коротких предложения для бесплатного предпросмотра) обязательно назови организацию/сторону, ключевую сумму и крайний срок из документа, если они там есть.",
    "В next_steps не советуй бездумно оплачивать спорную доплату, штраф или перерасчёт: если не показано основание или расчёт, первым шагом предлагай проверить расчёт, запросить детализацию или сверить показания до крайнего срока.",
    "Для медицинских бумаг (medical) прямо напоминай обсудить выводы с лечащим врачом и не менять лечение самостоятельно.",
  ].join(" ");

  const full = await callOpenAIJson<DocumentFull>(
    apiKey,
    model,
    instructions,
    buildUserContent(input, "Разбери приложенный документ или фотографии строго по схеме."),
    { name: "document_analyzer_result", schema: DOCUMENT_RESULT_SCHEMA },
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
    deadlines_count: Array.isArray(full.deadlines) ? full.deadlines.length : 0,
    amounts_count: Array.isArray(full.amounts) ? full.amounts.length : 0,
  };

  return { preview, full };
}

export async function runLetterDraft(
  apiKey: string,
  model: string,
  input: AnalyzeInput,
): Promise<{ preview: LetterPreview; full: LetterFull }> {
  const instructions = [
    "Ты помогаешь человеку 45+ составить спокойное, твёрдое и грамотное письмо, претензию или обращение в организацию.",
    "Никогда не придумывай даты, суммы, номера договоров, адреса или статьи закона, которых нет во входных данных - вместо отсутствующих данных ставь пометку в квадратных скобках вроде [указать номер договора] или [указать дату].",
    "Не угадывай пол заявителя: пиши безличным или нейтральным оборотом («Мною получено...», «Прошу предоставить...», «Обращаюсь по вопросу...»), если пользователь сам не указал пол.",
    "Запрещены штампы и пустые фразы вроде «в кратчайшие сроки», «полной и прозрачной информации», «благодарю за понимание и сотрудничество», «в переводе на счёт», «иных штрафных санкций».",
    "Соблюдай выбранный тон (спокойно и делово / твёрдо и корректно / по-человечески / официально).",
    "В opening напиши первые 2-3 предложения начала обращения для бесплатного фрагмента: сразу по делу, кому и зачем обращаемся, без воды.",
    "В key_points перечисли 2-5 конкретных смысловых опор письма (факты и требования, на которых держится позиция).",
    "В missing_info перечисли 0-4 конкретные вещи, которых не хватает в описании и стоит вписать перед отправкой (например: номер лицевого счёта, дата квитанции, адрес объекта).",
    "В body дай готовый текст с шапкой (Кому: ... / От: [ФИО, адрес, телефон или эл. почта]), ясной структурой требований и конкретным сроком ответа [например, в течение 10 рабочих дней].",
    "В checks_before_send дай 3-5 предметных проверок по фактам именно этого письма (никаких общих советов вроде проверки орфографии или делового стиля).",
    "В sending_steps дай 2-4 практичных шага, как отправить письмо и сохранить подтверждение (через официальный сайт или личный кабинет, электронно или заказным письмом с уведомлением, второй экземпляр с отметкой).",
  ].join(" ");

  const raw = await callOpenAIJson<LetterFull & { opening?: string }>(
    apiKey,
    model,
    instructions,
    buildUserContent(input, "Подготовь проект важного письма по этим фактам и материалам строго по схеме."),
    { name: "important_letter_result", schema: LETTER_RESULT_SCHEMA },
  );

  const keyPoints = Array.isArray(raw.key_points) ? raw.key_points.filter(Boolean) : [];
  const missingInfo = Array.isArray(raw.missing_info) ? raw.missing_info.filter(Boolean) : [];
  const checks = Array.isArray(raw.checks_before_send) ? raw.checks_before_send.filter(Boolean) : [];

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
    key_points: keyPoints,
    missing_info: missingInfo,
    arguments_count: keyPoints.length || Math.max(2, Math.min(5, body.split("\n\n").length)),
    checks_count: checks.length || 3,
  };

  const full: LetterFull = {
    subject: raw.subject || "Проект обращения",
    key_points: keyPoints,
    missing_info: missingInfo,
    body,
    attachments: Array.isArray(raw.attachments) ? raw.attachments.filter(Boolean) : [],
    checks_before_send: checks,
    sending_steps: Array.isArray(raw.sending_steps) ? raw.sending_steps.filter(Boolean) : [],
  };

  return { preview, full };
}
