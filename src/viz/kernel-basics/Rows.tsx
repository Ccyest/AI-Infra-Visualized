import { fmt } from "./rmsnorm";

interface RowProps {
  name: string;
  /** 还没轮到的行保留占位,不显示数值,避免布局跳动 */
  visible: boolean;
  active?: boolean;
  tone?: string;
}

function rowClass(visible: boolean, active: boolean): string {
  return `kb-row${visible ? "" : " is-hidden"}${active ? " is-active" : ""}`;
}

export function Row({ name, values, visible, active = false, tone = "" }: RowProps & { values: number[] }) {
  return (
    <div className={rowClass(visible, active)}>
      <span className="kb-row-name kb-mono">{name}</span>
      <div className="kb-row-cells">
        {values.map((value, index) => (
          <span className={`kb-cell ${tone}`} key={index}>{visible ? fmt(value) : ""}</span>
        ))}
      </div>
    </div>
  );
}

export function Scalar({ name, text, visible, active = false }: RowProps & { text: string }) {
  return (
    <div className={rowClass(visible, active)}>
      <span className="kb-row-name kb-mono">{name}</span>
      <div className="kb-row-cells">
        <span className="kb-cell kb-scalar">{visible ? text : ""}</span>
      </div>
    </div>
  );
}
