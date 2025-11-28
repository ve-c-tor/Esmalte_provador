import { GoogleGenAI, Type } from "@google/genai";
import { NailColorRecommendation, RealProduct } from "../types";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Analyzes the hand image to suggest colors based on skin tone.
 */
export const analyzeSkinToneAndSuggestColors = async (base64Image: string): Promise<NailColorRecommendation[]> => {
  const ai = getAI();
  
  // Clean base64 string
  const data = base64Image.split(',')[1];

  const prompt = `
    Analise esta imagem de uma mão. Identifique o tom de pele.
    Com base no tom de pele, sugira 5 cores de esmalte que ficariam elegantes e harmoniosas.
    Para cada cor, forneça um código HEX aproximado, um nome criativo (em Português), e uma breve explicação do porquê combina.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          { inlineData: { mimeType: 'image/jpeg', data: data } },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              hex: { type: Type.STRING, description: "Código hex da cor (ex: #FF0000)" },
              name: { type: Type.STRING, description: "Nome da cor em português" },
              description: { type: Type.STRING, description: "Descrição visual da cor" },
              reason: { type: Type.STRING, description: "Por que combina com o tom de pele" },
            },
            required: ["hex", "name", "description", "reason"]
          }
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as NailColorRecommendation[];
    }
    return [];
  } catch (error) {
    console.error("Erro na análise Gemini:", error);
    throw error;
  }
};

/**
 * Interprets a user's text search for a color and returns a structured color object.
 */
export const getColorFromQuery = async (query: string): Promise<NailColorRecommendation | null> => {
  const ai = getAI();
  const prompt = `
    O usuário está procurando um esmalte com a seguinte descrição/nome: "${query}".
    Identifique a cor mais provável.
    Retorne um JSON com o código HEX, um nome comercial comum para essa cor e uma descrição curta.
    No campo "reason", coloque "Resultado da sua busca por '${query}'".
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            hex: { type: Type.STRING },
            name: { type: Type.STRING },
            description: { type: Type.STRING },
            reason: { type: Type.STRING },
          },
          required: ["hex", "name", "description", "reason"]
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as NailColorRecommendation;
    }
    return null;
  } catch (error) {
    console.error("Erro ao interpretar cor:", error);
    return null;
  }
};

/**
 * Uses Search Grounding to find real products available in Brazil.
 */
export const findRealProducts = async (colorName: string, description: string): Promise<RealProduct[]> => {
  const ai = getAI();
  
  const prompt = `Encontre até 3 esmaltes reais disponíveis para compra no Brasil que correspondam à cor "${colorName}" (${description}). 
  Procure por marcas populares como Risqué, Colorama, Impala, Dailus. 
  Retorne a resposta como um array de objetos JSON, onde cada objeto tem os campos "title" (string), "brand" (string), e "url" (string). 
  Se nenhum produto for encontrado, retorne um array JSON vazio ([]).`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      }
    });

    if (response.text) {
      let jsonString = response.text;
      const match = jsonString.match(/```json\n([\s\S]*?)\n```/);
      if (match && match[1]) {
          jsonString = match[1];
      }
      
      try {
          let parsedResult = JSON.parse(jsonString);
          
          if (Array.isArray(parsedResult)) {
              return parsedResult as RealProduct[];
          } else if (typeof parsedResult === 'object' && parsedResult !== null) {
              return [parsedResult] as RealProduct[];
          }
          return [];

      } catch (e) {
          console.warn("Não foi possível analisar o JSON da resposta de busca do Gemini.", e);
          return [];
      }
    }
    return [];

  } catch (error) {
    console.error("Erro na busca de produtos:", error);
    return [];
  }
};

/**
 * Applies a given nail polish color to the nails in an image using AI.
 */
export const applyNailPolish = async (base64Image: string, colorHex: string, colorName: string): Promise<string | null> => {
  const ai = getAI();
  const data = base64Image.split(',')[1];

  const prompt = `
    Na imagem fornecida, aplique um esmalte da cor "${colorName}" (código HEX aproximado: ${colorHex}) em todas as unhas visíveis.
    A aplicação deve ser precisa, cobrindo apenas as unhas, com um acabamento brilhante e realista.
    Não altere o resto da imagem. Apenas retorne a imagem modificada.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          { inlineData: { mimeType: 'image/jpeg', data } },
          { text: prompt }
        ]
      },
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        const base64String = part.inlineData.data;
        return `data:image/jpeg;base64,${base64String}`;
      }
    }

    console.error("A IA não retornou uma imagem.");
    return null;

  } catch (error) {
    console.error("Erro ao aplicar esmalte com IA:", error);
    throw error;
  }
};