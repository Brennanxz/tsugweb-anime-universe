type RpcClient = { rpc: (fn: "is_brennan") => PromiseLike<{ data: boolean | null }> };

/** Only Brennanxz may moderate feedback, publish as Bot TsuGWeb and manage TsuG verify. */
export async function assertBrennan(supabase: RpcClient) {
  const { data } = await supabase.rpc("is_brennan");
  if (!data) throw new Error("Acceso exclusivo de Brennanxz.");
}
