import './styles.css'

interface ButtonContainerProps {
  button: { id: number; sheetID: string; cells: string; priorFormula?: string; updateBy: number };
  handleIDChange: (btnID: number, newsheetID: string) => void;
  handleFormulaChange: (btnID: number, newFormula: string) => void;
  handleUpdateByChange: (btnID: number, newUpdateBy: number) => void;
  handleCellsChange: (btnID: number, newCells: string) => void;
  handleBtnClick: (sheetID: string, cells: string, updateBy: number, priorFormula?: string) => void;
}

export const ButtonContainer = ({
  button,
  handleIDChange,
  handleFormulaChange,
  handleUpdateByChange,
  handleCellsChange,
  handleBtnClick
}: ButtonContainerProps) => {
  const btnID = button.id;
  const btnPriorFormula = button.priorFormula;
  const btnUpdateBy = button.updateBy;
  const btnCells = button.cells;
  const sheetID = button.sheetID;

  const checkBtnParams = () => {
    if (!sheetID || !btnUpdateBy || !btnCells) {
      if (!sheetID) alert("No ID set!")
      if (!btnUpdateBy && btnUpdateBy == 0) alert("No update value set!")
      if (!btnCells) alert("No cells set!")
      return false;
    }
    return true;
  }

  return (
    <div key={btnID} className="button-item">
      <button
        onClick={() =>
          checkBtnParams() && handleBtnClick(sheetID, btnCells, btnUpdateBy, btnPriorFormula)
        }
      >
        Button {btnID + 1}
      </button>
      <div className="button-values">
        <input
          type="text"
          placeholder="Enter spreadsheet sheetID..."
          value={sheetID}
          onChange={(e) => handleIDChange(btnID, e.target.value)}
        />
        <input
          type="text"
          placeholder='Formula before the new value...'
          value={btnPriorFormula}
          onChange={(e) => handleFormulaChange(btnID, e.target.value)}
        />
        <input
          type="text"
          placeholder='Enter cells to edit...'
          value={btnCells}
          onChange={(e) => handleCellsChange(btnID, e.target.value)}
        />
        <input
          type="number"
          placeholder="Update amount..."
          value={btnUpdateBy}
          onChange={(e) => handleUpdateByChange(btnID, Number(e.target.value))}
        />
      </div>
    </div>
  )
}

export default ButtonContainer