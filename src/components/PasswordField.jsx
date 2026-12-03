import { useState } from "react";

/** Password input with a Show/Hide toggle, shared by the Login and Register pages. */
export default function PasswordField({ value, onChange, placeholder, minLength, autoComplete, inputStyle }) {
  const [visible, setVisible] = useState(false);
  return (
    <div style={{ position: "relative" }}>
      <input
        type={visible ? "text" : "password"}
        required
        minLength={minLength}
        autoComplete={autoComplete}
        style={{ ...inputStyle, paddingRight: "4.5rem" }}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
      />
      <button
        type="button"
        onClick={() => setVisible(v => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        style={toggleStyle}
      >
        {visible ? "Hide" : "Show"}
      </button>
    </div>
  );
}

const toggleStyle = {
  position: "absolute", right: "0.35rem", top: "50%", transform: "translateY(-50%)",
  minHeight: "36px", minWidth: "52px", padding: "0 0.6rem",
  background: "none", border: "none", borderRadius: "6px",
  color: "#b0b0b0", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer",
};
