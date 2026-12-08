import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { characterClasses } from "@/lib/character-classes";
import { AccountButton, useAccount } from "./account";
import { AccountData } from "./data-boundary";
import { MasterCampaigns, SavedCharacters } from "./campaigns";
import { saveCharacter } from "@/lib/campaigns.functions";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { clansForClass, clanLabel, withBonus } from "@/lib/clans";
import { ATTRIBUTE_DIE, attributes, classDiscount } from "@/lib/attributes";
import { listCharacters } from "@/lib/campaigns.functions";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { InstallButton } from "./app-chrome";

type IconName =
  | "book"
  | "chevron"
  | "coins"
  | "crown"
  | "heart"
  | "lock"
  | "mage"
  | "shield"
  | "spark"
  | "swords"
  | "user";

function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  const paths: Record<IconName, ReactNode> = {
    book: <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5v-16Zm16 0A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5v-16Z" />,
    chevron: <path d="m9 18 6-6-6-6" />,
    coins: <><ellipse cx="12" cy="6" rx="7" ry="3" /><path d="M5 6v4c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 10v4c0 1.7 3.1 3 7 3s7-1.3 7-3v-4M5 14v4c0 1.7 3.1 3 7 3s7-1.3 7-3v-4" /></>,
    crown: <path d="m3 7 4 4 5-7 5 7 4-4-2 11H5L3 7Zm3 14h12" />,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />,
    lock: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2" /></>,
    mage: <><path d="m12 3 4 7-4 2-4-2 4-7Z" /><path d="M7 21v-3a5 5 0 0 1 10 0v3M4 21h16M9 13l-3-2m9 2 3-2" /></>,
    shield: <path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10Zm0-15v10m-4-5h8" />,
    spark: <path d="m12 2 1.6 6.4L20 10l-6.4 1.6L12 18l-1.6-6.4L4 10l6.4-1.6L12 2Zm7 14 .7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7L19 16Z" />,
    swords: <><path d="m14.5 5.5 4-3 3 3-3 4M13 7l4 4M5.5 14.5l-3 4 3 3 4-3M7 13l4 4M4 4l16 16M4 20 20 4" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  };

  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

export function MesaExperience({ role = "jogador", playerView = "choice" }: { role?: "jogador" | "mestre"; playerView?: "choice" | "create" | "saved" }) {
  const navigate = useNavigate();
  const [characterClass, setCharacterClass] = useState("guerreiro");
  const [name, setName] = useState("");
  const [notice, setNotice] = useState("");

  const { playerId } = useAccount();
  const client = useQueryClient();
  const save = useServerFn(saveCharacter);
  const fetchCharacters = useServerFn(listCharacters);
  const mutation = useMutation({
    mutationFn: () => save({ data: { name: name.trim(), classId: selectedClass.id } }),
    onSuccess: async (id) => {
      const list = await client.fetchQuery({ queryKey: ["characters"], queryFn: () => fetchCharacters() }).catch(() => null);
      await client.invalidateQueries({ queryKey: ["characters"] });
      const hero = list?.find((item) => item.id === id);
      toast.success(hero ? `Personagem salvo! Clã sorteado: ${clanLabel(hero.clan)}. Agora role os atributos.` : "Personagem salvo. Agora role os atributos.");
      await navigate({ to: "/personagens" });
    },
    onError: (e) => toast.error(e.message),
  });
  const classes = characterClasses;
  const selectedClass = classes.find((item) => item.id === characterClass) ?? classes[0];
  const setPlayerView = (view: "choice" | "create" | "saved") => {
    setNotice("");
    void navigate({ to: view === "create" ? "/personagens/novo" : view === "saved" ? "/personagens" : "/" });
  };
  const chooseRole = (nextRole: "jogador" | "mestre") => {
    void navigate({ to: nextRole === "mestre" ? "/mestre" : "/" });
  };

  const submitCharacter = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) { setNotice("Escolha um nome para o seu personagem."); return; }
    if (!playerId) { toast.error("Entre na sua conta ou jogue como convidado."); return; }
    mutation.mutate();
  };

  return (
    <div className="bg-background text-foreground">
      <main className="relative z-[1] mx-auto max-w-6xl px-5 pb-20 pt-12 lg:px-8 lg:pt-8">
        <section className="mx-auto max-w-2xl text-center lg:max-w-3xl">
          <span className="eyebrow"><span className="h-px w-8 bg-primary/50" />Portais da aventura<span className="h-px w-8 bg-primary/50" /></span>
          <h1 className="mt-5 font-display text-4xl font-semibold tracking-normal text-foreground sm:text-5xl">Como você deseja jogar?</h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-primary sm:text-base">
            Escolha o seu papel nesta jornada. Cada caminho oferece ferramentas próprias para viver e conduzir a história.
          </p>
        </section>

        <section className="mx-auto mt-8 grid max-w-3xl grid-cols-2 gap-3 border-b border-border p-2 lg:mt-6 lg:max-w-4xl">
          <RoleButton active={role === "jogador"} icon="user" title="Jogador" subtitle="Crie e viva seu herói" onClick={() => chooseRole("jogador")} />
          <RoleButton active={role === "mestre"} icon="crown" title="Mestre" subtitle="Conduza a aventura" onClick={() => chooseRole("mestre")} />
        </section>

        {role === "jogador" ? (
          <section className="mx-auto mt-6 max-w-4xl lg:max-w-5xl">
            {playerView === "choice" && (
              <div className="panel enter">
                <div className="panel-heading">
                  <span className="icon-medallion"><Icon name="shield" /></span>
                  <div>
                    <p className="eyebrow !justify-start">Caminho do jogador</p>
                    <h2 className="mt-1 font-display text-2xl font-semibold text-foreground">Escolha seu aventureiro</h2>
                  </div>
                </div>
                <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-7">
                  <ActionCard icon="spark" title="Criar personagem" text="Dê vida a um novo herói, escolha sua classe e defina sua origem." button="Começar criação" onClick={() => setPlayerView("create")} featured />
                  <ActionCard icon="book" title="Personagem existente" text="Retorne à jornada com um personagem que você já criou." button="Ver personagens" onClick={() => setPlayerView("saved")} />
                </div>
              </div>
            )}

            {playerView === "saved" && (
              <div className="panel enter">
                <PanelTop title="Seus personagens" subtitle="Escolha um herói para continuar a aventura." onBack={() => setPlayerView("choice")} />
                <SavedCharacters />
              </div>
            )}

            {playerView === "create" && (
              <AccountData><form onSubmit={submitCharacter} className="panel enter">
                <PanelTop title="Novo personagem" subtitle="As primeiras linhas da sua lenda começam aqui." onBack={() => setPlayerView("choice")} />
                <div className="grid gap-8 p-5 sm:p-7 lg:grid-cols-[1fr_280px]">
                  <div className="space-y-7">
                    <div>
                      <label htmlFor="name" className="field-label">Nome do personagem</label>
                      <input id="name" value={name} onChange={(e) => { setName(e.target.value); setNotice(""); }} placeholder="Como seu herói será chamado?" className="field-input" />
                    </div>

                    <fieldset>
                      <legend className="field-label">Escolha sua classe</legend>
                      <div className="grid gap-3 sm:grid-cols-3">
                        {classes.map((item) => (
                          <Button variant="ghost" type="button" key={item.id} onClick={() => setCharacterClass(item.id)} className={`mesa-button class-card ${characterClass === item.id ? "class-card-active" : ""}`}>
                            <span className="class-icon"><Icon name={item.icon} /></span>
                            <span className="mt-3 font-display text-base text-foreground">{item.name}</span>
                            <span className="mt-1 text-xs leading-5 text-muted-foreground">{item.description}</span>
                          </Button>
                        ))}
                      </div>
                    </fieldset>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <span className="field-label">Subclasse</span>
                        <div className="locked-field"><Icon name="lock" className="h-4 w-4" /><span>Desbloqueada na jornada</span></div>
                        <p className="mt-2 text-xs text-muted-foreground">Definida automaticamente ao cumprir os requisitos.</p>
                      </div>
                      <div>
                        <span className="field-label">Clã (sorteado)</span>
                        <ul className="space-y-1.5 rounded-lg border border-border p-3 text-xs">
                          {clansForClass(selectedClass.id).map((r) => (
                            <li key={r.id} className="flex justify-between gap-2"><span className="text-foreground">{r.name} · {r.chance}%</span><span className="text-right text-muted-foreground">{r.clans.map((c) => c.name).join(", ")} · +{r.bonus}%</span></li>
                          ))}
                        </ul>
                        <p className="mt-2 text-xs text-muted-foreground">O clã é sorteado ao salvar e aumenta vida e mana.</p>
                      </div>
                    </div>
                  </div>

                  <aside className="character-sheet">
                    <p className="eyebrow !justify-start">Ficha inicial</p>
                    <div className="mt-5 flex items-center gap-3">
                      <span className="grid h-12 w-12 place-items-center rounded-full border border-primary/35 bg-primary/10 text-primary"><Icon name={selectedClass.icon} /></span>
                      <div>
                        <p className="font-display text-lg text-foreground">{name || "Herói sem nome"}</p>
                        <p className="text-xs text-primary">{selectedClass.name} · Nível 1</p>
                        <p className="mt-1 text-xs text-muted-foreground">Clã sorteado ao salvar</p>
                      </div>
                    </div>
                    <div className="my-6 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
                    <Stat icon="heart" label="Vida" value={`${withBonus(selectedClass.hp, "comum")}–${withBonus(selectedClass.hp, "mitico")}`} color="text-destructive" />
                    <Stat icon="spark" label="Mana" value={`${withBonus(selectedClass.mana, "comum")}–${withBonus(selectedClass.mana, "mitico")}`} color="text-mana" />
                    <Stat icon="coins" label="Moedas" value={0} color="text-primary" locked />
                    <div className="mb-3 rounded-lg border border-border/20 bg-background/55 p-3">
                      <p className="text-sm text-primary">Atributos · dado de {ATTRIBUTE_DIE} lados</p>
                      <ul className="mt-2 space-y-1 text-xs">
                        {attributes.map((a) => <li key={a.id} className="flex justify-between gap-2"><span className="text-foreground">{a.name}</span><span className="text-muted-foreground">dado −{classDiscount(selectedClass.id, a.id)}</span></li>)}
                      </ul>
                      <p className="mt-2 text-xs leading-5 text-muted-foreground">Depois de concluir, você rola um dado para cada atributo.</p>
                    </div>
                    <div className="mt-6 rounded-lg border border-border/20 bg-background/20 p-3 text-xs leading-5 text-muted-foreground">
                      Vida e mana vêm da classe, com bônus do clã sorteado. As moedas só podem mudar durante a aventura.
                    </div>
                  </aside>
                </div>
                <div className="flex flex-col items-center justify-between gap-3 border-t border-primary/20 bg-background/10 px-5 py-4 sm:flex-row sm:px-7">
                  <p role="status" className={`text-sm ${notice.startsWith("Escolha") ? "text-destructive" : "text-primary"}`}>{notice}</p>
                  <Button variant="ghost" type="submit" className="mesa-button primary-button" disabled={mutation.isPending}>{mutation.isPending ? "Salvando…" : "Concluir personagem"} <Icon name="chevron" className="h-4 w-4" /></Button>
                </div>
              </form></AccountData>
            )}
          </section>
        ) : (
          <MasterCampaigns />
        )}
      </main>
    </div>
  );
}

function RoleButton({ active, icon, title, subtitle, onClick }: { active: boolean; icon: IconName; title: string; subtitle: string; onClick: () => void }) {
  return (
    <Button variant="ghost" type="button" onClick={onClick} className={`mesa-button role-button ${active ? "role-button-active" : ""}`}>
      <span className="role-icon"><Icon name={icon} /></span>
      <span className="text-left"><span className="block font-display text-lg">{title}</span><span className="mt-0.5 hidden text-xs text-muted-foreground sm:block">{subtitle}</span></span>
      {active && <span className="ml-auto hidden h-2 w-2 rounded-full bg-primary  sm:block" />}
    </Button>
  );
}

function ActionCard({ icon, title, text, button, onClick, featured = false }: { icon: IconName; title: string; text: string; button: string; onClick: () => void; featured?: boolean }) {
  return (
    <Button variant="ghost" type="button" onClick={onClick} className={`mesa-button action-card group ${featured ? "action-card-featured" : ""}`}>
      <span className="icon-medallion"><Icon name={icon} /></span>
      <h3 className="mt-5 font-display text-xl font-semibold text-foreground">{title}</h3>
      <p className="mt-2 min-h-12 text-sm leading-6 text-primary">{text}</p>
      <span className="mt-6 flex items-center gap-2 text-xs font-semibold uppercase tracking-normal text-primary">{button}<Icon name="chevron" className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
    </Button>
  );
}

function PanelTop({ title, subtitle, onBack }: { title: string; subtitle: string; onBack: () => void }) {
  return (
    <div className="panel-heading">
      <Button variant="ghost" type="button" onClick={onBack} className="mesa-button grid h-9 w-9 rotate-180 place-items-center rounded-full border border-primary/30 text-primary transition hover:border-primary/60 hover:text-primary" aria-label="Voltar">
        <Icon name="chevron" className="h-4 w-4" />
      </Button>
      <div><h2 className="font-display text-2xl font-semibold text-foreground">{title}</h2><p className="mt-1 text-sm text-muted-foreground">{subtitle}</p></div>
    </div>
  );
}

function Stat({ icon, label, value, color, locked = false }: { icon: IconName; label: string; value: number | string; color: string; locked?: boolean }) {
  return (
    <div className="mb-3 flex items-center rounded-lg border border-border/20 bg-background/55 p-3">
      <Icon name={icon} className={`h-4 w-4 ${color}`} />
      <span className="ml-2 text-sm text-primary">{label}</span>
      <span className="ml-auto font-display text-lg text-foreground">{value}</span>
      {locked && <Icon name="lock" className="ml-2 h-3 w-3 text-muted-foreground" />}
    </div>
  );
}

export function MesaHeader() { return (
      <header className="app-safe-top sticky top-0 z-10 border-b border-primary/20 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 py-4 sm:flex sm:justify-between lg:px-8">
          <Link to="/" className="flex items-center gap-3" aria-label="Mesa do Mestre">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-primary/35 bg-primary/10 text-foreground">
              <Icon name="swords" className="h-5 w-5" />
            </span>
            <span>
              <span className="block font-display text-sm font-semibold leading-tight text-foreground sm:text-lg">Mesa do Mestre <span className="beta-badge inline-block font-sans">Beta 0.4</span></span>
              <span className="mt-1 block text-[9px] uppercase tracking-normal text-primary">Crônicas & aventuras</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 rounded-full border border-primary/20 bg-background/20 p-1 sm:flex">
            <Button asChild variant="ghost" className="mesa-button nav-item"><Link to="/mestre">Campanhas</Link></Button>
            <Button asChild variant="ghost" className="nav-item nav-item-active"><Link to="/">Jogar</Link></Button>
            <Button variant="ghost" disabled title="Não disponível no arquivo enviado" className="mesa-button nav-item">Compêndio</Button>
          </nav>

          <div className="flex shrink-0 items-center gap-2"><InstallButton /><AccountButton /></div>
        </div>
      </header>

  ); }
