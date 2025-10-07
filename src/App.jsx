import React, { useState, useMemo } from "react";
import "./App.css";

const MAX = 5; // when a hand reaches >= MAX it becomes 0

function normalize(v) {
  return v >= MAX ? 0 : v;
}

export default function App() {
  // state: [p1L, p1R, p2L, p2R]
  const [hands, setHands] = useState([1, 1, 1, 1]);
  const [currentPlayer, setCurrentPlayer] = useState(1);
  const [message, setMessage] = useState("Player 1's turn");
  const [selectedAttackFrom, setSelectedAttackFrom] = useState(null); // index of from hand (0..1)
  const [selectedSplit, setSelectedSplit] = useState(null); // used for UI: desired split value for left hand

  // helpers to read indices
  const pIndex = (player) => (player === 1 ? 0 : 2);
  const otherPlayer = (p) => (p === 1 ? 2 : 1);

  // check winner
  const winner = useMemo(() => {
    const [a,b,c,d] = hands;
    if (a === 0 && b === 0) return 2;
    if (c === 0 && d === 0) return 1;
    return null;
  }, [hands]);

  const resetGame = () => {
    setHands([1,1,1,1]);
    setCurrentPlayer(1);
    setMessage("Player 1's turn");
    setSelectedAttackFrom(null);
    setSelectedSplit(null);
  };

  // attempt attack: from current player's hand (0 or 1) to opponent's hand (0 or 1)
  const handleAttack = (fromHandIdx, toHandIdx) => {
    if (winner) return;
    const base = pIndex(currentPlayer);      // 0 for p1, 2 for p2
    const oppBase = pIndex(otherPlayer(currentPlayer));
    const fromIdx = base + fromHandIdx;      // absolute index in hands
    const toIdx = oppBase + toHandIdx;
    const fromVal = hands[fromIdx];
    const toVal = hands[toIdx];

    // validation
    if (fromVal === 0) {
      setMessage("Cannot attack with an empty (0) hand.");
      return;
    }
    if (toVal === 0) {
      setMessage("That opponent hand is already 0.");
      return;
    }

    const newHands = [...hands];
    newHands[toIdx] = normalize(toVal + fromVal);
    setHands(newHands);
    // switch turn
    const next = 3 - currentPlayer;
    setCurrentPlayer(next);
    setMessage(`Player ${next}'s turn`);
    setSelectedAttackFrom(null);
    setSelectedSplit(null);
  };

  // split: redistribute current player's fingers: leftHandNew should be in range [0..(left+right)]
  // but both hands cannot be negative, and we typically don't allow a 0/total that is same as before.
  const handleSplit = (leftNew) => {
    if (winner) return;
    const base = pIndex(currentPlayer); // 0 or 2
    const left = hands[base];
    const right = hands[base + 1];
    const total = left + right;

    // validations
    if (leftNew < 0 || leftNew > total) {
      setMessage("Invalid split value.");
      return;
    }
    const rightNew = total - leftNew;
    // Usually splits that make no change should be disallowed
    if (leftNew === left && rightNew === right) {
      setMessage("Split does not change anything.");
      return;
    }
    // also don't allow both to be zero unless total was 0 (but total 0 shouldn't happen for player moving)
    if (leftNew === 0 && rightNew === 0) {
      setMessage("Invalid split: both hands can't be 0.");
      return;
    }

    const newHands = [...hands];
    newHands[base] = normalize(leftNew);
    newHands[base + 1] = normalize(rightNew);
    setHands(newHands);

    const next = 3 - currentPlayer;
    setCurrentPlayer(next);
    setMessage(`Player ${next}'s turn`);
    setSelectedSplit(null);
  };

  // compute legal splits for current player (returns array of possible left-hand values)
  const legalSplits = useMemo(() => {
    const base = pIndex(currentPlayer);
    const left = hands[base];
    const right = hands[base + 1];
    const total = left + right;
    const res = [];
    // enumerate leftNew from 0..total
    for (let ln = 0; ln <= total; ln++) {
      const rn = total - ln;
      // ignore if both zero and total>0
      if (ln === 0 && rn === 0 && total > 0) continue;
      // ignore if same distribution (no-op)
      if (ln === left && rn === right) continue;
      res.push(ln);
    }
    return res;
  }, [hands, currentPlayer]);

  // UI helpers to disable attack buttons
  const isAttackDisabled = (fromHandIdx, toHandIdx) => {
    if (winner) return true;
    const fromVal = hands[pIndex(currentPlayer) + fromHandIdx];
    const toVal = hands[pIndex(otherPlayer(currentPlayer)) + toHandIdx];
    return fromVal === 0 || toVal === 0;
  };

  // display helper
  const handLabel = (val) => val === 0 ? "0" : String(val);

  return (
    <div className="container">
      <h1>Chopsticks — 2 Player (Human vs Human)</h1>

      <div className="status">
        {winner ? <strong>Player {winner} wins 🎉</strong> : <strong>{message}</strong>}
        <button onClick={resetGame} className="reset">Reset</button>
      </div>

      <div className="board">
        {/* Player 2 (top) */}
        <div className={`player p2 ${currentPlayer===2 ? "active":""}`}>
          <h3>Player 2</h3>
          <div className="hands-row">
            <div className="hand">
              <div className="hand-value">{handLabel(hands[2])}</div>
              <div className="hand-index">L</div>
              <div className="controls">
                <button disabled={isAttackDisabled(0,0)} onClick={() => handleAttack(0,0)}>Attack → P1 L</button>
                <button disabled={isAttackDisabled(0,1)} onClick={() => handleAttack(0,1)}>Attack → P1 R</button>
              </div>
            </div>

            <div className="hand">
              <div className="hand-value">{handLabel(hands[3])}</div>
              <div className="hand-index">R</div>
              <div className="controls">
                <button disabled={isAttackDisabled(1,0)} onClick={() => handleAttack(1,0)}>Attack → P1 L</button>
                <button disabled={isAttackDisabled(1,1)} onClick={() => handleAttack(1,1)}>Attack → P1 R</button>
              </div>
            </div>
          </div>
        </div>

        {/* Player 1 (bottom) */}
        <div className={`player p1 ${currentPlayer===1 ? "active":""}`}>
          <h3>Player 1</h3>
          <div className="hands-row">
            <div className="hand">
              <div className="hand-value">{handLabel(hands[0])}</div>
              <div className="hand-index">L</div>
              <div className="controls">
                <button disabled={isAttackDisabled(0,0)} onClick={() => handleAttack(0,0)}>Attack → P2 L</button>
                <button disabled={isAttackDisabled(0,1)} onClick={() => handleAttack(0,1)}>Attack → P2 R</button>
              </div>
            </div>

            <div className="hand">
              <div className="hand-value">{handLabel(hands[1])}</div>
              <div className="hand-index">R</div>
              <div className="controls">
                <button disabled={isAttackDisabled(1,0)} onClick={() => handleAttack(1,0)}>Attack → P2 L</button>
                <button disabled={isAttackDisabled(1,1)} onClick={() => handleAttack(1,1)}>Attack → P2 R</button>
              </div>
            </div>
          </div>

          {/* Split UI (only shows when it's this player's turn) */}
          <div className="split-section">
            <h4>Splits / Transfers</h4>
            {legalSplits.length === 0 ? (
              <div>No valid splits.</div>
            ) : (
              <div className="splits">
                {legalSplits.map((ln) => (
                  <button
                    key={ln}
                    className="split-btn"
                    onClick={() => handleSplit(ln)}
                  >
                    Left = {ln} | Right = {hands[pIndex(currentPlayer)] + hands[pIndex(currentPlayer)+1] - ln}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="notes">
        <p>Rules: attack adds fingers; if a hand reaches {MAX} or more it becomes 0.</p>
      </div>
    </div>
  );
}
