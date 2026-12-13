import Image from "next/image";

export function AuthShell({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <div className="container-x py-12">
      <div className="card mx-auto grid max-w-4xl overflow-hidden md:grid-cols-2">
        <div className="velvet-bg relative hidden min-h-[420px] md:block">
          <Image src="/img/nath.jpg" alt="" fill sizes="400px" className="object-cover opacity-60 mix-blend-luminosity" />
          <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-velvet-950/90 to-transparent p-8 text-ivory">
            <p className="font-display text-2xl text-gold-300" style={{ fontFamily: "var(--font-display)" }}>खेडीकर ज्वेलर्स</p>
            <p className="text-ivory/80">Traditional jewellery, billed at today&apos;s rate.</p>
          </div>
        </div>
        <div className="p-6 sm:p-10">
          <h1 className="h-display text-3xl">{title}</h1>
          <p className="mb-6 mt-1 text-muted">{sub}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
