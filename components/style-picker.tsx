import { ChevronDown } from "lucide-react";
import { cardStyles, type CardStyle } from "../lib/card-styles";

export function StylePicker({ label, style, onStyleChange }: {
  label: string;
  style: CardStyle;
  onStyleChange: (style: CardStyle) => void;
}) {
  return (
    <label className="style-picker">
      <span className="micro">{label}</span>
      <span className="style-picker-field">
        <select value={style} onChange={(event) => onStyleChange(event.target.value as CardStyle)}>
          {Object.entries(cardStyles).map(([key, option]) => <option key={key} value={key}>{option.label}</option>)}
        </select>
        <ChevronDown size={17} aria-hidden="true"/>
      </span>
    </label>
  );
}
