import { Switch } from "@/components/ui/switch";
import { GROUPS, RULES } from "@/checker/rules";

type Props = { enabled: ReadonlySet<string>; onToggle: (ruleId: string, on: boolean) => void };

export function RuleSwitches({ enabled, onToggle }: Props) {
  return (
    <section aria-labelledby="rules-heading" className="space-y-4">
      <h2 id="rules-heading" className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        Rules
      </h2>
      {GROUPS.map((group) => (
        <div key={group.id} className="rounded-md border border-border bg-card">
          <div className="border-b border-border px-3 py-2.5">
            <h3 className="text-sm font-semibold">{group.title}</h3>
            <p className="text-xs text-muted-foreground">{group.about}</p>
          </div>
          <ul className="divide-y divide-border">
            {RULES.filter((rule) => rule.group === group.id).map((rule) => (
              <li key={rule.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 px-3 py-2.5">
                <label htmlFor={`rule-${rule.id}`} className="min-w-0 cursor-pointer">
                  <span className="block text-sm font-medium">
                    {rule.number}. {rule.title}
                  </span>
                  <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{rule.flags}</span>
                </label>
                <Switch
                  id={`rule-${rule.id}`}
                  className="mt-0.5"
                  checked={enabled.has(rule.id)}
                  onCheckedChange={(on) => onToggle(rule.id, on)}
                />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
