import Image from "next/image";

const PERKS = [
  "История заказов и их статусы",
  "Избранное — сохраните кофе, к которому хотите вернуться",
  "Адрес и телефон подставятся при оформлении",
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-10 md:pt-14">
      <div className="panel grid overflow-hidden md:grid-cols-[1fr_1.1fr]">
        <div className="relative isolate hidden min-h-[560px] flex-col justify-end bg-ink p-10 text-paper md:flex">
          <Image
            src="/hero-barista.jpg"
            alt=""
            fill
            sizes="(min-width: 768px) 45vw, 0px"
            className="-z-20 object-cover object-[30%_center]"
          />
          <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-ink via-ink/70 to-ink/10" />
          <p className="font-display text-4xl leading-tight font-bold">
            Свой человек <em className="text-[#e8a87c]">в&nbsp;кофейне</em>
          </p>
          <ul className="mt-6 space-y-3 text-sm text-paper/85">
            {PERKS.map((perk) => (
              <li key={perk} className="flex gap-3">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                {perk}
              </li>
            ))}
          </ul>
        </div>
        <div className="p-7 sm:p-10 md:p-14">{children}</div>
      </div>
    </div>
  );
}
