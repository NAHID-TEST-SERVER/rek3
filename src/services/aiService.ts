import { GoogleGenAI } from "@google/genai";
import { db, rtdb } from "../firebase";
import { collection, getDocs } from "firebase/firestore";
import { ref, get } from "firebase/database";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function getSiteData() {
  const productsSnapshot = await get(ref(rtdb, "products"));
  const products = productsSnapshot.val() ? Object.values(productsSnapshot.val()) : [];
  
  const usersSnapshot = await getDocs(collection(db, "users"));
  const users = usersSnapshot.docs.map(doc => doc.data());
  
  const settingsSnapshot = await getDocs(collection(db, "settings"));
  const settings = settingsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

  return {
    productCount: products.length,
    products,
    settings,
    adminContact: "01715836897",
    developerContact: "01328276240"
  };
}

export async function askAI(question: string, context: any) {
  const safeContext = context || {
    productCount: 0,
    adminContact: "01715836897",
    developerContact: "01328276240",
    products: []
  };

  const prompt = `
    You are a helpful AI assistant for an e-commerce website.
    Use the following context to answer the user's question in Bengali.
    Keep the answer concise, helpful, and friendly.
    If the user asks about sensitive data, do not reveal it.
    If the user asks for contact info, provide it.
    If the user asks for WhatsApp, provide a link in the format: [WhatsApp-এ যোগাযোগ](https://wa.me/8801328276240).
    
    Context:
    - Product count: ${safeContext.productCount}
    - Admin contact: ${safeContext.adminContact}
    - Developer contact: ${safeContext.developerContact}
    - Products: ${JSON.stringify(safeContext.products.slice(0, 10))} (only showing first 10 for brevity)
    
    User Question: ${question}
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
  });

  return response.text || "দুঃখিত, আমি এই প্রশ্নের উত্তর দিতে পারছি না।";
}
