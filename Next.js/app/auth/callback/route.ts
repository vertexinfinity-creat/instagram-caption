import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const requestedPath = searchParams.get("next") ?? "/";
  const destination = new URL(requestedPath, request.url);
  const nextPath =
    destination.origin === request.nextUrl.origin
      ? `${destination.pathname}${destination.search}${destination.hash}`
      : "/";

  if (!code || !isSupabaseConfigured()) {
    return NextResponse.redirect(new URL("/login?authError=confirmation", request.url));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    console.error("Could not exchange the Supabase confirmation code.", error);
    return NextResponse.redirect(new URL("/login?authError=confirmation", request.url));
  }

  return NextResponse.redirect(new URL(nextPath, request.url));
}
