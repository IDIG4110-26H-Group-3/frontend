import { useState, type FormEvent } from "react";
import { useAppContainer } from "@/di/AppContainerProvider";
import { useUiState } from "@/viewmodel/base/useViewModel";
import { MOCK_PASSWORD } from "@/data/mock/MockApis";
import { Icon } from "../../../components/common/Icon";
import "./LoginScreen.css";

export function LoginScreen() {
  const { sessionViewModel, config } = useAppContainer();
  const state = useUiState(sessionViewModel);
  const [email, setEmail] = useState(config.useMock ? "owner@house.no" : "");
  const [password, setPassword] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void sessionViewModel.login(email, password);
  };

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={submit} noValidate>
        <div className="brand">
          <div className="brand-mark">
            <Icon name="home" size={18} />
          </div>
          <div className="brand-name">APP</div>
        </div>
        <h1>Sign in to your house</h1>

        <label className="field">
          Email
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="field">
          Password
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>

        {state.errorMessage && (
          <div className="banner" role="alert">
            {state.errorMessage}
          </div>
        )}

        <button type="submit" className="btn btn-primary login-submit" disabled={state.isLoading}>
          {state.isLoading ? "Signing in…" : "Sign in"}
        </button>

        {config.useMock && (
          <p className="muted login-hint">
            Demo mode with emulated sensors. Use any email and the password <b>{MOCK_PASSWORD}</b>.
          </p>
        )}
      </form>
    </div>
  );
}
