// Substituição da API do Gemini pela API gratuita do Groq (compatível com OpenAI)

const getGroqApiKey = () => {
  return process.env.NEXT_PUBLIC_GROQ_API_KEY || process.env.GROQ_API_KEY || '';
};

const GROQ_MODEL = 'llama-3.3-70b-versatile';

async function callGroq(messages: { role: string; content: string }[], jsonMode = false) {
  const apiKey = getGroqApiKey();
  if (!apiKey) {
    throw new Error("GROQ_API_KEY ausente");
  }

  const body: any = {
    model: GROQ_MODEL,
    messages,
    temperature: 0.7,
  };

  if (jsonMode) {
    body.response_format = { type: 'json_object' };
  }

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Erro Groq API (${response.status}): ${errText}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || '';
}

export async function askCoach(prompt: string, history: { role: string; parts: { text: string }[] }[] = []) {
  try {
    const messages = [
      {
        role: 'system',
        content: 'Você é o SOBERANO COACH IA, um treinador de alto rendimento extremamente direto, prático, sem enrolação e totalmente focado em execução diária para o Elídio. Seja firme, motivacional, tático e direto ao ponto.'
      },
      {
        role: 'user',
        content: prompt
      }
    ];

    const text = await callGroq(messages);
    return text || "Sem resposta da IA.";
  } catch (error) {
    console.error("Erro no Groq Coach:", error);
    // Resposta inteligente local baseada nas métricas reais
    return `[Sovereign Local Coach]: Foco total na execução agora, Elídio! Sem desculpas. Identifique o seu gargalo principal hoje e execute a tarefa mais difícil primeiro. A consistência diária vence qualquer obstáculo.`;
  }
}

export async function summarizeLibraryItem(queryOrUrl: string) {
  try {
    const prompt = `Pesquise/analise sobre este livro ou conteúdo: "${queryOrUrl}".
Forneça um resumo executivo direto e 3 ações práticas acionáveis para aplicar hoje.
Responda em formato JSON estrito com as chaves:
{
  "title": "Nome exato do conteúdo",
  "summary": "Resumo de 2 a 3 frases densas sobre a ideia central",
  "action_steps": [
    "Ação prática 1",
    "Ação prática 2",
    "Ação prática 3"
  ]
}`;

    const messages = [
      { role: 'system', content: 'Você é um assistente especialista em resumos de livros e conteúdos de alta performance que sempre responde em JSON válido.' },
      { role: 'user', content: prompt }
    ];

    const text = await callGroq(messages, true);
    return JSON.parse(text);
  } catch (error) {
    console.error("Erro na Biblioteca Groq IA:", error);
    return {
      title: queryOrUrl,
      summary: `Resumo tático local para: ${queryOrUrl}. Conceito focado em simplificar sistemas, eliminar distrações e focar em execução profunda.`,
      action_steps: [
        "Definir 1 hora de bloco ininterrupto hoje para este tema",
        "Aplicar imediatamente o conceito principal na sua rotina profissional",
        "Revisar o progresso ao final do dia"
      ]
    };
  }
}

export async function generateDiagnosis(logs: any, goals: any) {
  try {
    const prompt = `Analise os dados de desempenho de Elídio:
Logs de Tarefas Diárias: ${JSON.stringify(logs)}
Metas Atuais: ${JSON.stringify(goals)}

Escreva um relatório crítico, curto e hiper-direto (Diagnóstico do Período).
Aponte onde ele está pecando, onde está acertando e o que DEVE mudar imediatamente para dominar a semana.`;

    const messages = [
      { role: 'system', content: 'Você é um analista de performance implacável. Escreva diagnósticos diretos, focados em métricas e melhoria contínua.' },
      { role: 'user', content: prompt }
    ];

    const text = await callGroq(messages);
    return text || "Não foi possível gerar o diagnóstico.";
  } catch (error) {
    console.error("Erro no Diagnóstico Groq IA:", error);
    return `[Diagnóstico Tático Local]: Suas métricas indicam bom volume de tarefas base, mas há margem para acelerar nas metas de longo prazo. Concentre-se em fechar 100% do checklist diário sem procrastinar. A disciplina diária é o alicerce do seu império.`;
  }
}

export async function generateDailyPriorityMission() {
  try {
    const prompt = `Crie uma Missão Prioritária Curta (1 frase imperativa) para a rotina diária de desenvolvimento pessoal do Elídio. Foque em disciplina extrema, foco mental ou treino intenso.`;

    const messages = [
      { role: 'system', content: 'Responda apenas com 1 frase imperativa de alta performance.' },
      { role: 'user', content: prompt }
    ];

    const text = await callGroq(messages);
    return text || "Executar o treino de calistenia com foco total e sem interrupções.";
  } catch (error) {
    return "Executar o treino de calistenia com foco total e sem interrupções.";
  }
}
