import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request) {
  let credentials;
  try {
    credentials = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Requisição de login inválida." },
      { status: 400 }
    );
  }

  const username =
    typeof credentials?.username === "string" ? credentials.username.trim() : "";
  const password =
    typeof credentials?.password === "string" ? credentials.password : "";
  const configuredUsername = process.env.DEV_LOGIN_USERNAME?.trim();
  const configuredEmail = process.env.DEV_LOGIN_EMAIL?.trim();

  if (!configuredUsername || !configuredEmail) {
    return NextResponse.json(
      { error: "O login por username não está configurado no servidor." },
      { status: 503 }
    );
  }

  if (!username || !password) {
    return NextResponse.json(
      { error: "Informe o nome de usuário e a senha." },
      { status: 400 }
    );
  }

  if (username.toLowerCase() !== configuredUsername.toLowerCase()) {
    return NextResponse.json(
      { error: "Usuário ou senha inválidos." },
      { status: 401 }
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: configuredEmail,
    password,
  });

  if (error) {
    return NextResponse.json(
      { error: "Usuário ou senha inválidos." },
      { status: 401 }
    );
  }

  return NextResponse.json({ success: true });
}
