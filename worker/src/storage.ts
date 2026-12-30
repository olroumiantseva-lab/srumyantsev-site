import ops from "../ydb/operations.json";
type Scalar = string | number | null;
const encoder = new TextEncoder();
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), v => v.toString(16).padStart(2, "0")).join("");
const fromHex = (s: string) => new Uint8Array(s.match(/../g)!.map(x => parseInt(x, 16)));

export class YdbStorage {
  constructor(private url: string, private secret: string) {}
  private async rpc<T>(data: object): Promise<T> {
    if (!/^https:\/\/functions\.yandexcloud\.net\/[a-z0-9]+$/.test(this.url || "") || !/^[a-f0-9]{64}$/.test(this.secret || "")) throw new Error("STORAGE_CONFIG");
    const body = JSON.stringify(data), ts = String(Date.now());
    const key = await crypto.subtle.importKey("raw", fromHex(this.secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const signature = hex(await crypto.subtle.sign("HMAC", key, encoder.encode(ts + "\n" + body)));
    const res = await fetch(this.url, { method: "POST", redirect: "manual", headers: { "Content-Type": "application/json", "X-Ded-Ts": ts, "X-Ded-Signature": signature }, body, signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error("STORAGE_UNAVAILABLE");
    const payload = await res.json() as { ok?: boolean; result: T };
    if (!payload.ok) throw new Error("STORAGE_UNAVAILABLE");
    return payload.result;
  }
  prepare(sql: string) {
    const key = sql.trim().replace(/\s+/g, " ");
    const op = (ops as Record<string, {id:string; select:boolean; types:string[]}>)[key];
    if (!op) throw new Error("UNKNOWN_STORAGE_OPERATION");
    const exec = (args: Scalar[]) => {
      if (args.length !== op.types.length) throw new Error("BAD_STORAGE_PARAMETERS");
      return this.rpc<{rows: Record<string, unknown>[]; meta: {last_row_id: number}}>( { op: "query", id: op.id, args });
    };
    const bound = (args: Scalar[]) => ({
      first: async <T=Record<string, unknown>>() => (await exec(args)).rows[0] as T || null,
      run: async () => ({ success: true, meta: (await exec(args)).meta }),
    });
    return { ...bound([]), bind: (...args: Scalar[]) => bound(args) };
  }
  fulfill(id:number, amount:number, isTest:boolean) {
    return this.rpc<{changed:boolean;access_code:string|null}>({op:"fulfill",id,amount,isTest});
  }
  claimFree(email:string,kind:string,runId:string,clientToken:string,ipHash:string) {
    return this.rpc<"ok"|"used"|"rate"|"missing">({op:"claimFree",email,kind,runId,clientToken,ipHash});
  }
}
