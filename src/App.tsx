import React, { useState, useEffect } from "react";
import ButtonContainer from "./components/ButtonContainer";
import "./App.css";

interface AuthToken {
  grantedScopes: string[];
  token: string;
}

interface AuthState {
  token: string | null;
  isAuthenticated: boolean;
  error: string | null;
}

interface SheetIDButton {
  id: number;
  sheetID: string;
  cells: string;
  priorFormula: string;
  updateBy: number;
}

const STORAGE_KEY = "configurable_app_state";

interface AppState {
  title: string;
  count: number;
  buttons: SheetIDButton[];
}

const App: React.FC = () => {
  const [auth, setAuth] = useState<AuthState>({
    token: null,
    isAuthenticated: false,
    error: null,
  });
  const [title, setTitle] = useState("Job Hunt Buttons");
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [count, setCount] = useState(3);

  const authenticate = async (): Promise<string | null> => {
    try {
      const response = await new Promise<{ token?: AuthToken; error?: string }>((resolve) => {
        chrome.runtime.sendMessage({ type: 'GET_AUTH_TOKEN' }, resolve);
      });

      if (response.error) {
        setAuth({ token: null, isAuthenticated: false, error: response.error });
        return null;
      }

      if (response.token) {
        setAuth({ token: response.token.token, isAuthenticated: true, error: null });
        return response.token.token;
      } else {
        setAuth({ token: null, isAuthenticated: false, error: 'No token received' });
        return null;
      }
    } catch (error) {
      console.error(error);
      setAuth({ token: null, isAuthenticated: false, error: 'Failed to authenticate' });
      return null;
    }
  };
  const [buttons, setButtons] = useState<SheetIDButton[]>(
    Array.from({ length: 3 }, (_, i) => ({ id: i, sheetID: "", cells: "", priorFormula: "", updateBy: 0 }))
  );

  // Attempt authentication on mount
  useEffect(() => {
    authenticate();
  }, []);

  /** Load saved state */
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed: AppState = JSON.parse(saved);
      setTitle(parsed.title);
      setCount(parsed.count);
      setButtons(parsed.buttons);
    }
  }, []);

  /** Save state whenever data changes */
  useEffect(() => {
    const data: AppState = { title, count, buttons };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [title, count, buttons]);

  const handleTitleClick = () => setIsEditingTitle(true);
  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setTitle(e.target.value);
  const handleTitleBlur = () => setIsEditingTitle(false);

  const handleCountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newCount = Math.max(0, Number(e.target.value) || 0);
    setCount(newCount);
    setButtons(
      Array.from({ length: newCount }, (_, i) => ({
        id: i,
        sheetID: buttons[i]?.sheetID || "",
        cells: buttons[i]?.cells || "",
        priorFormula: buttons[i]?.priorFormula || "",
        updateBy: buttons[i]?.updateBy || 0,
      }))
    );
  };

  const handleIDChange = (btnID: number, newSheetID: string) => {
    setButtons((prev) =>
      prev.map((btn, i) => (i === btnID ? { ...btn, sheetID: newSheetID } : btn))
    );
  };

  const handleFormulaChange = (btnID: number, newFormula: string) => {
    setButtons((prev) =>
      prev.map((btn, i) => (i === btnID ? { ...btn, priorFormula: newFormula } : btn))
    );
  }

  const handleUpdateByChange = (btnID: number, newUpdateBy: number) => {
    setButtons((prev) =>
      prev.map((btn, i) => (i === btnID ? { ...btn, updateBy: newUpdateBy } : btn))
    );
  }

  const handleCellsChange = (btnID: number, newCells: string) => {
    setButtons((prev) =>
      prev.map((btn, i) => (i === btnID ? { ...btn, cells: newCells } : btn))
    );
  }

  const handleBtnClick = async (newSheetID: string, cells: string, updateBy: number, priorFormula?: string) => {
    let token = auth.token;
    if (!token) {
      token = await authenticate();
      if (!token) {
        // If still no token after authentication attempt, show error
        alert('Please sign in with Google to continue');
        return;
      }
    }

    try {
      // 1️⃣ Get current value
      const res = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${newSheetID}/values/${cells}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          }
        }
      )
      const json = await res.json()
      const currentValue = parseInt(json?.values?.[0]?.[0] || '0', 10)

      // 2️⃣ Increment and send update
      const newValue = priorFormula ? `${priorFormula} + ${currentValue + updateBy}` : currentValue + updateBy;
      await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${newSheetID}/values/${cells}?valueInputOption=USER_ENTERED`,
        {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            range: cells,
            values: [[newValue]]
          }),
        }
      )
      alert(`Cell updated to ${newValue}`)
    } catch (err) {
      console.error(err)
      alert('Failed to update cell')
    }
  }

  return (
    <div className="App">
      <header className="App-header">
        {!auth.isAuthenticated && (
          <button onClick={authenticate} className="auth-button">
            Sign in with Google
          </button>
        )}
        {auth.error && <div className="auth-error">{auth.error}</div>}
        {isEditingTitle ? (
          <input
            type="text"
            value={title}
            onChange={handleTitleChange}
            onBlur={handleTitleBlur}
            autoFocus
          />
        ) : (
          <div className="title-container" onClick={handleTitleClick}>
            <h1 className="editable-title">{title}</h1>
            <span className="edit-icon">✏️</span>
          </div>
        )}
      </header>
      <span>Ensure your Google Sheets IDs and formulas are correct!</span>

      <div className="config">
        <label>
          Count:
          <input
            type="number"
            value={count}
            onChange={handleCountChange}
            min={0}
          />
        </label>
      </div>

      <div className="button-row">
        {buttons.map((btn) => (
          <ButtonContainer
            key={btn.id}
            button={btn}
            handleIDChange={handleIDChange}
            handleFormulaChange={handleFormulaChange}
            handleUpdateByChange={handleUpdateByChange}
            handleCellsChange={handleCellsChange}
            handleBtnClick={handleBtnClick}
          />
        ))}
      </div>
    </div>
  );
};

export default App;
