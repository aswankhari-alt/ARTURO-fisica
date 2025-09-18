
import React, { useState, useMemo, FormEvent, useEffect, useCallback, DragEvent } from 'react';
import { createRoot } from 'react-dom/client';

// From types.ts
enum GamePhase {
  Intro,
  Phase1,
  Phase1End,
  Phase2,
  Phase2End,
  Phase3,
  Phase3End,
  Phase4,
  EndSuccess,
  EndFailure,
}

interface Coin {
  id: number;
  position: number; // Position from -15 to 15
}


// From components/icons.tsx
const ArrowDownIcon: React.FC = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M16 17l-4 4m0 0l-4-4m4 4V3" />
  </svg>
);

const ArrowUpIcon: React.FC = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M8 7l4-4m0 0l4 4m-4-4v18" />
  </svg>
);


// From components/Modal.tsx
interface ModalProps {
  title: string;
  children: React.ReactNode;
  onConfirm: () => void;
}

const Modal: React.FC<ModalProps> = ({ title, children, onConfirm }) => {
  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in-fast">
      <div className="bg-slate-800 border border-cyan-500/50 rounded-lg p-6 max-w-lg w-full mx-4 shadow-2xl shadow-cyan-500/20">
        <h2 className="text-2xl font-bold text-cyan-400 mb-4 font-orbitron">{title}</h2>
        <div className="text-slate-300 mb-6">{children}</div>
        <div className="text-right">
          <button
            onClick={onConfirm}
            className="bg-cyan-500 text-slate-900 font-bold py-2 px-6 rounded-md hover:bg-cyan-400 transition-colors"
          >
            Continuar
          </button>
        </div>
      </div>
      <style>{`
        .animate-fade-in-fast { animation: fadeIn 0.2s ease-out forwards; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
      `}</style>
    </div>
  );
};


// From components/PhaseIntro.tsx
interface PhaseIntroProps {
  title: string;
  narrative: string;
  buttonText: string;
  onNext: () => void;
}

const PhaseIntro: React.FC<PhaseIntroProps> = ({ title, narrative, buttonText, onNext }) => {
  return (
    <div className="bg-slate-800/50 backdrop-blur-sm border border-cyan-500/30 rounded-lg p-8 text-center shadow-2xl shadow-cyan-500/10 animate-fade-in">
      <h1 className="text-3xl font-bold text-cyan-400 mb-4 font-orbitron">{title}</h1>
      <p className="text-slate-300 text-lg leading-relaxed mb-8 max-w-3xl mx-auto">{narrative}</p>
      <button
        onClick={onNext}
        className="bg-cyan-500 text-slate-900 font-bold py-3 px-8 rounded-md hover:bg-cyan-400 transition-all duration-300 shadow-lg shadow-cyan-500/20 hover:shadow-cyan-400/40 transform hover:scale-105"
      >
        {buttonText}
      </button>
    </div>
  );
};


// From components/Phase1Seesaw.tsx
interface Phase1SeesawProps {
  onComplete: () => void;
  teamNumber: number;
}

const RULER_LENGTH_CM = 30;
const FULCRUM_POSITION_CM = 15;

const Phase1Seesaw: React.FC<Phase1SeesawProps> = ({ onComplete, teamNumber }) => {
  const [coins, setCoins] = useState<Coin[]>([]);
  const [nextCoinId, setNextCoinId] = useState(1);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showHintModal, setShowHintModal] = useState(false);

  const addCoin = (rulerPositionCm: number) => {
    // position from -15 to 15 relative to fulcrum
    const position = rulerPositionCm - FULCRUM_POSITION_CM;
    const newCoin: Coin = { id: nextCoinId, position };
    setCoins([...coins, newCoin]);
    setNextCoinId(nextCoinId + 1);
  };
  
  const removeCoin = (id: number) => {
      setCoins(coins.filter(c => c.id !== id));
  }

  const netTorque = useMemo(() => {
    return coins.reduce((total, coin) => total + coin.position, 0);
  }, [coins]);
  
  const rotation = useMemo(() => {
    return Math.max(-20, Math.min(20, netTorque * 2));
  }, [netTorque]);

  const checkBalance = () => {
    if (netTorque === 0 && coins.length > 1) {
      setShowSuccessModal(true);
    } else {
      setShowHintModal(true);
    }
  };

  const RulerMarkings = () => {
    const marks = [];
    for (let i = 0; i <= RULER_LENGTH_CM; i++) {
      const isMajor = i % 5 === 0;
      marks.push(
        <div key={i} className="absolute h-full" style={{ left: `${(i / RULER_LENGTH_CM) * 100}%` }}>
          <div className={`w-px ${isMajor ? 'h-4 bg-slate-300' : 'h-2 bg-slate-500'}`} />
          {isMajor && <span className="absolute -bottom-5 -translate-x-1/2 text-xs text-slate-400">{i}</span>}
        </div>
      );
    }
    return <>{marks}</>;
  };
  
  const CoinSlots = () => {
    return (
      <div className="absolute top-0 left-0 w-full h-full flex">
        {[...Array(RULER_LENGTH_CM + 1)].map((_, i) => (
          <div key={i} className="flex-1 h-full cursor-pointer" onClick={() => addCoin(i)} />
        ))}
      </div>
    );
  }

  return (
    <div className="p-6 bg-slate-800/50 backdrop-blur-sm border border-cyan-500/30 rounded-lg shadow-2xl shadow-cyan-500/10">
      {showSuccessModal && (
        <Modal title="¡Equilibrio Logrado!" onConfirm={onComplete}>
          <p>Has aplicado exitosamente el principio del torque. La suma de los torques en ambos lados es cero, creando un sistema estable.</p>
        </Modal>
      )}
      {showHintModal && (
        <Modal title="Desequilibrio Detectado" onConfirm={() => setShowHintModal(false)}>
          <p>El balancín no está equilibrado. Recuerda: τ = Fuerza × distancia. Para equilibrar, los torques horarios deben igualar a los torques antihorarios. Intenta colocar monedas en el lado opuesto para contrarrestar el giro. ¡Necesitas al menos dos monedas!</p>
        </Modal>
      )}

      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-cyan-400 font-orbitron">Fase I: El Balancín Espacial</h2>
        <p className="text-slate-400">Equipo de Ingeniería N° {teamNumber}</p>
        <p className="text-slate-300 mt-2">Coloca las monedas (discos) en la regla para lograr el equilibrio. El fulcro está en la marca de 15 cm.</p>
      </div>
      
      <div className="h-64 flex items-center justify-center">
         <div className="relative" style={{width: '600px'}}>
             <div 
                className="h-2 bg-gradient-to-r from-sky-400 to-cyan-400 rounded-full relative transition-transform duration-500 ease-out"
                style={{ transform: `rotate(${rotation}deg)` }}
             >
                <RulerMarkings />
                <CoinSlots />
                {coins.map(coin => (
                    <div 
                      key={coin.id} 
                      className="absolute -top-8 w-6 h-6 bg-yellow-400 rounded-full border-2 border-yellow-600 shadow-md flex items-center justify-center cursor-pointer"
                      style={{ left: `calc(${(coin.position + FULCRUM_POSITION_CM) / RULER_LENGTH_CM * 100}% - 12px)` }}
                      onClick={() => removeCoin(coin.id)}
                      title="Haz clic para quitar"
                    >
                    </div>
                ))}
             </div>
             {/* Fulcrum */}
             <div className="absolute top-2 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[20px] border-l-transparent border-r-[20px] border-r-transparent border-b-[30px] border-b-slate-600"></div>
         </div>
      </div>

      <div className="mt-16 text-center flex justify-center items-center space-x-4">
        <button onClick={() => setCoins([])} className="bg-slate-600 text-white font-bold py-2 px-6 rounded-md hover:bg-slate-500 transition-colors">Reiniciar</button>
        <button onClick={checkBalance} className="bg-cyan-500 text-slate-900 font-bold py-3 px-8 rounded-md hover:bg-cyan-400 transition-all duration-300 shadow-lg shadow-cyan-500/20 transform hover:scale-105">Verificar Equilibrio</button>
      </div>
    </div>
  );
};


// From components/Phase2FBD.tsx
interface Phase2FBDProps {
  onComplete: () => void;
  teamNumber: number;
}

type ForceType = 'weight1' | 'weight2' | 'reaction';
type TargetId = 'pos1' | 'pos2' | 'fulcrum';

interface Force {
  id: ForceType;
  label: string;
  placedAt: TargetId | null;
}

const initialForces: Force[] = [
  { id: 'weight1', label: 'Peso 1', placedAt: null },
  { id: 'reaction', label: 'Reacción Fulcro', placedAt: null },
  { id: 'weight2', label: 'Peso 2', placedAt: null },
];

const Phase2FBD: React.FC<Phase2FBDProps> = ({ onComplete, teamNumber }) => {
  const [forces, setForces] = useState<Force[]>(initialForces);
  const [draggedForceId, setDraggedForceId] = useState<ForceType | null>(null);
  const [feedback, setFeedback] = useState<{ target: TargetId; correct: boolean } | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const handleDragStart = (e: DragEvent<HTMLDivElement>, id: ForceType) => {
    setDraggedForceId(id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>, targetId: TargetId) => {
    e.preventDefault();
    if (!draggedForceId) return;

    const isCorrect = 
      (draggedForceId === 'weight1' && targetId === 'pos1') ||
      (draggedForceId === 'weight2' && targetId === 'pos2') ||
      (draggedForceId === 'reaction' && targetId === 'fulcrum');

    setFeedback({ target: targetId, correct: isCorrect });
    setTimeout(() => setFeedback(null), 1500);

    if (isCorrect) {
      setForces(prevForces => 
        prevForces.map(f => f.id === draggedForceId ? { ...f, placedAt: targetId } : f)
      );
    }
    
    setDraggedForceId(null);
  };
  
  const checkCompletion = () => {
      const allPlacedCorrectly = forces.every(f => 
        (f.id === 'weight1' && f.placedAt === 'pos1') ||
        (f.id === 'weight2' && f.placedAt === 'pos2') ||
        (f.id === 'reaction' && f.placedAt === 'fulcrum')
      );
      if(allPlacedCorrectly) {
          setShowSuccessModal(true);
      }
  };

  React.useEffect(() => {
    if (forces.every(f => f.placedAt !== null)) {
      checkCompletion();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [forces]);

  const unplacedForces = forces.filter(f => f.placedAt === null);

  const getForceIcon = (id: ForceType) => id === 'reaction' ? <ArrowUpIcon /> : <ArrowDownIcon />;

  return (
    <div className="p-6 bg-slate-800/50 backdrop-blur-sm border border-cyan-500/30 rounded-lg shadow-2xl shadow-cyan-500/10">
       {showSuccessModal && (
        <Modal title="¡Diagrama Correcto!" onConfirm={onComplete}>
          <p>Has construido un Diagrama de Cuerpo Libre (DCL) perfecto. Esto es fundamental para analizar las fuerzas en cualquier sistema de ingeniería.</p>
        </Modal>
      )}

      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-cyan-400 font-orbitron">Fase II: Lenguaje de Ingenieros</h2>
        <p className="text-slate-400">Equipo de Ingeniería N° {teamNumber}</p>
        <p className="text-slate-300 mt-2">Arrastra y suelta las flechas de fuerza para construir el Diagrama de Cuerpo Libre (DCL) del balancín.</p>
      </div>

      <div className="grid grid-cols-3 gap-4 h-64 items-end relative bg-slate-900/50 p-4 rounded-lg">
        {/* Drop Targets */}
        <div id="pos1" onDragOver={handleDragOver} onDrop={(e) => handleDrop(e, 'pos1')} className="h-full border-2 border-dashed border-slate-600 rounded-lg flex flex-col justify-end items-center p-2 relative">
            <div className="w-10 h-10 bg-yellow-500 rounded-md"></div>
            <span className="text-sm mt-2">Moneda 1</span>
             {feedback?.target === 'pos1' && <span className={`absolute top-2 text-sm ${feedback.correct ? 'text-green-400' : 'text-red-400'}`}>{feedback.correct ? "Correcto" : "Incorrecto"}</span>}
        </div>
        <div id="fulcrum" onDragOver={handleDragOver} onDrop={(e) => handleDrop(e, 'fulcrum')} className="h-full border-2 border-dashed border-slate-600 rounded-lg flex flex-col justify-end items-center p-2 relative">
             <div className="w-0 h-0 border-l-[20px] border-l-transparent border-r-[20px] border-r-transparent border-b-[30px] border-b-slate-500"></div>
             <span className="text-sm mt-2">Fulcro</span>
             {feedback?.target === 'fulcrum' && <span className={`absolute top-2 text-sm ${feedback.correct ? 'text-green-400' : 'text-red-400'}`}>{feedback.correct ? "Correcto" : "Incorrecto"}</span>}
        </div>
        <div id="pos2" onDragOver={handleDragOver} onDrop={(e) => handleDrop(e, 'pos2')} className="h-full border-2 border-dashed border-slate-600 rounded-lg flex flex-col justify-end items-center p-2 relative">
            <div className="w-10 h-10 bg-yellow-500 rounded-md"></div>
            <span className="text-sm mt-2">Moneda 2</span>
             {feedback?.target === 'pos2' && <span className={`absolute top-2 text-sm ${feedback.correct ? 'text-green-400' : 'text-red-400'}`}>{feedback.correct ? "Correcto" : "Incorrecto"}</span>}
        </div>

        {/* Placed forces */}
        {forces.map(force => {
            if (!force.placedAt) return null;
            let styles = {};
            if (force.placedAt === 'pos1') styles = { top: '30%', left: '16.66%', transform: 'translate(-50%, -50%)' };
            if (force.placedAt === 'fulcrum') styles = { top: '30%', left: '50%', transform: 'translate(-50%, -50%)' };
            if (force.placedAt === 'pos2') styles = { top: '30%', left: '83.33%', transform: 'translate(-50%, -50%)' };
            
            return (
                <div key={force.id} className="absolute flex flex-col items-center text-cyan-400" style={styles}>
                    {getForceIcon(force.id)}
                    <span>{force.label}</span>
                </div>
            )
        })}
      </div>

      <div className="mt-8">
        <h3 className="text-lg font-bold text-center text-cyan-300 mb-4">Fuerzas Disponibles</h3>
        <div className="flex justify-center items-center space-x-8">
          {unplacedForces.map(force => (
            <div 
              key={force.id} 
              draggable 
              onDragStart={(e) => handleDragStart(e, force.id)}
              className="flex flex-col items-center p-4 border border-slate-700 rounded-lg cursor-grab active:cursor-grabbing bg-slate-800 hover:bg-slate-700 transition-colors"
            >
              {getForceIcon(force.id)}
              <span className="mt-2 text-slate-300">{force.label}</span>
            </div>
          ))}
          {unplacedForces.length === 0 && <p className="text-green-400">¡Todas las fuerzas han sido ubicadas!</p>}
        </div>
      </div>
    </div>
  );
};


// From components/Phase3Quiz.tsx
interface Phase3QuizProps {
  onComplete: () => void;
  teamNumber: number;
}

interface Puzzle {
    id: number;
    question: string;
    answer: number;
}

const puzzles: Puzzle[] = [
    { id: 1, question: "Si 3 monedas se colocan a 5 cm a la izquierda del fulcro (posición -5), ¿en qué posición a la derecha debes colocar 1 moneda para equilibrar?", answer: 15 },
    { id: 2, question: "Una moneda está en la posición +8. Otra está en -4. ¿Dónde debes colocar una tercera moneda para lograr el equilibrio?", answer: -4 },
    { id: 3, question: "Dos monedas están en la posición -10. ¿Cuántas monedas debes colocar en la posición +5 para equilibrar?", answer: 4 },
];

const Phase3Quiz: React.FC<Phase3QuizProps> = ({ onComplete, teamNumber }) => {
  const [currentPuzzleIndex, setCurrentPuzzleIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState('');
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [showFeedback, setShowFeedback] = useState<{correct: boolean, message: string} | null>(null);

  const currentPuzzle = useMemo(() => puzzles[currentPuzzleIndex], [currentPuzzleIndex]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const answerNum = parseFloat(userAnswer);

    if (answerNum === currentPuzzle.answer) {
      setCorrectAnswers(c => c + 1);
      setShowFeedback({correct: true, message: '¡Respuesta Correcta! Desbloqueando fragmento del manual...'});
      setTimeout(() => {
          setShowFeedback(null);
          setUserAnswer('');
          if (currentPuzzleIndex < puzzles.length - 1) {
              setCurrentPuzzleIndex(i => i + 1);
          } else {
              // Quiz complete
          }
      }, 2000);
    } else {
      setShowFeedback({correct: false, message: 'Cálculo incorrecto. Revisa el principio de torques: τ_izquierda = τ_derecha.'});
      setTimeout(() => setShowFeedback(null), 3000);
    }
  };
  
  const isQuizComplete = correctAnswers === puzzles.length;

  return (
    <div className="p-6 bg-slate-800/50 backdrop-blur-sm border border-cyan-500/30 rounded-lg shadow-2xl shadow-cyan-500/10 text-center">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-cyan-400 font-orbitron">Fase III: Principios Inquebrantables</h2>
        <p className="text-slate-400">Equipo de Ingeniería N° {teamNumber}</p>
        <p className="text-slate-300 mt-2">Responde los acertijos para desbloquear el manual secreto de ingeniería espacial.</p>
      </div>

      <div className="bg-slate-900/50 p-8 rounded-lg max-w-2xl mx-auto">
        <div className="mb-4">
            <h3 className="text-xl text-cyan-300 font-orbitron">Principios de Equilibrio Estático</h3>
            <p className="text-2xl font-mono text-yellow-400 my-2">ΣF = 0 &nbsp;&nbsp;&nbsp; | &nbsp;&nbsp;&nbsp; Στ = 0</p>
        </div>
        
        {!isQuizComplete ? (
            <div>
                <p className="text-lg text-slate-200 mb-4">{currentPuzzle.question}</p>
                <form onSubmit={handleSubmit} className="flex flex-col items-center gap-4">
                    <input 
                        type="number"
                        value={userAnswer}
                        onChange={(e) => setUserAnswer(e.target.value)}
                        className="bg-slate-700 border border-slate-500 text-white text-center text-lg rounded-md p-2 w-48 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                        placeholder="Tu respuesta"
                        required
                    />
                    <button type="submit" className="bg-cyan-500 text-slate-900 font-bold py-2 px-6 rounded-md hover:bg-cyan-400 transition-colors disabled:bg-slate-600">
                        Enviar Cálculo
                    </button>
                </form>
                {showFeedback && (
                    <div className={`mt-4 text-lg ${showFeedback.correct ? 'text-green-400' : 'text-red-400'}`}>
                        {showFeedback.message}
                    </div>
                )}
            </div>
        ) : (
             <div className="text-center text-green-400 animate-fade-in">
                <h3 className="text-2xl font-bold font-orbitron">¡Manual Desbloqueado!</h3>
                <p className="mt-2 text-slate-200">Has demostrado maestría en los principios abstractos. Preparado para la aplicación final.</p>
            </div>
        )}
      </div>
      
      <div className="mt-8">
        <h3 className="text-lg font-semibold text-slate-300">Progreso del Manual</h3>
        <div className="w-full bg-slate-700 rounded-full h-4 mt-2">
            <div className="bg-gradient-to-r from-cyan-500 to-blue-500 h-4 rounded-full transition-all duration-500" style={{width: `${(correctAnswers/puzzles.length)*100}%`}}></div>
        </div>
        <p className="text-sm text-slate-400 mt-1">{correctAnswers} / {puzzles.length} fragmentos desbloqueados.</p>
      </div>

      {isQuizComplete && (
        <div className="mt-8">
            <button onClick={onComplete} className="bg-green-500 text-white font-bold py-3 px-8 rounded-md hover:bg-green-400 transition-all duration-300 shadow-lg shadow-green-500/20 transform hover:scale-105">
                Proceder a la Misión Final
            </button>
        </div>
      )}
    </div>
  );
};


// From components/Phase4Bridge.tsx
interface Phase4BridgeProps {
  onComplete: (success: boolean) => void;
  teamNumber: number;
}

const ASTRONAUT_MASS_KG = 100;
const GRAVITY = 9.8;
const ASTRONAUT_WEIGHT_N = ASTRONAUT_MASS_KG * GRAVITY;
const BRIDGE_LENGTH_M = 10;
const ASTRONAUT_POS_M = 2;

// Calculations
// Sum of torques around A = 0
// FB * 10 - (100 * 9.8) * 2 = 0
// FB = (1960) / 10 = 196 N
const CORRECT_FB = 196;
// Sum of forces = 0
// FA + FB - (100 * 9.8) = 0
// FA = 980 - 196 = 784 N
const CORRECT_FA = 784;

const Phase4Bridge: React.FC<Phase4BridgeProps> = ({ onComplete, teamNumber }) => {
  const [fa, setFa] = useState('');
  const [fb, setFb] = useState('');
  const [showHintModal, setShowHintModal] = useState(false);
  const [isBridgeVibrating, setIsBridgeVibrating] = useState(false);
  
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const faNum = parseFloat(fa);
    const fbNum = parseFloat(fb);
    const faCorrect = Math.abs(faNum - CORRECT_FA) < 1; // Tolerance for floating point
    const fbCorrect = Math.abs(fbNum - CORRECT_FB) < 1;

    if (faCorrect && fbCorrect) {
      onComplete(true);
    } else {
      setIsBridgeVibrating(true);
      setShowHintModal(true);
      setTimeout(() => setIsBridgeVibrating(false), 1000);
    }
  };

  return (
    <div className="p-6 bg-slate-800/50 backdrop-blur-sm border border-cyan-500/30 rounded-lg shadow-2xl shadow-cyan-500/10">
      {showHintModal && (
        <Modal title="¡Alerta de Estrés Estructural!" onConfirm={() => setShowHintModal(false)}>
          <p>Los cálculos de reacción son incorrectos y el puente es inestable. Revisa tus cálculos.</p>
          <p className="mt-2 font-bold text-cyan-300">Pista: Para encontrar F<sub>B</sub>, calcula la suma de los torques con respecto al pilar A (Στ<sub>A</sub> = 0).</p>
        </Modal>
      )}

      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-cyan-400 font-orbitron">Fase IV: El Puente Estelar INA-73</h2>
        <p className="text-slate-400">Equipo de Ingeniería N° {teamNumber}</p>
        <p className="text-slate-300 mt-2">Calcula las fuerzas de reacción en los pilares A y B para estabilizar el puente.</p>
      </div>
      
      {/* Bridge Visualization */}
      <div className="my-8 h-48 bg-slate-900/50 p-4 rounded-lg flex flex-col justify-end">
          <div className="relative h-20">
              {/* Bridge Beam */}
              <div className={`h-4 bg-gradient-to-r from-slate-500 to-slate-400 w-full absolute bottom-10 ${isBridgeVibrating ? 'animate-shake' : ''}`}></div>
              {/* Pillars */}
              <div className="absolute w-6 h-12 bg-slate-600 bottom-0 left-0">
                  <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 font-bold">A</span>
              </div>
              <div className="absolute w-6 h-12 bg-slate-600 bottom-0 right-0">
                  <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 font-bold">B</span>
              </div>
              {/* Astronaut */}
              <div className="absolute bottom-14" style={{left: `${(ASTRONAUT_POS_M / BRIDGE_LENGTH_M) * 100}%`}}>
                  <div className="w-8 h-12 bg-white rounded-t-full"></div>
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-red-500">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" /></svg>
                  </div>
                  <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-xs text-white whitespace-nowrap">{ASTRONAUT_WEIGHT_N.toFixed(0)} N</span>
              </div>
              <div className="absolute bottom-2 text-xs text-slate-400" style={{left: `${(ASTRONAUT_POS_M / BRIDGE_LENGTH_M) * 100 / 2}%`}}>2m</div>
              <div className="absolute bottom-2 text-xs text-slate-400" style={{left: '50%'}}>10m</div>
          </div>
      </div>
      
      <form onSubmit={handleSubmit} className="max-w-md mx-auto">
          <p className="text-center text-lg text-slate-200 mb-4">Ingresa las fuerzas de reacción (en Newtons):</p>
          <div className="flex justify-around items-center">
              <div className="flex flex-col items-center">
                  <label htmlFor="fa" className="text-xl font-bold text-cyan-300 mb-2">F<sub>A</sub></label>
                  <input id="fa" type="number" step="any" value={fa} onChange={(e) => setFa(e.target.value)} className="bg-slate-700 border border-slate-500 text-white text-center text-lg rounded-md p-2 w-32 focus:ring-2 focus:ring-cyan-500 focus:outline-none" required />
              </div>
              <div className="flex flex-col items-center">
                  <label htmlFor="fb" className="text-xl font-bold text-cyan-300 mb-2">F<sub>B</sub></label>
                  <input id="fb" type="number" step="any" value={fb} onChange={(e) => setFb(e.target.value)} className="bg-slate-700 border border-slate-500 text-white text-center text-lg rounded-md p-2 w-32 focus:ring-2 focus:ring-cyan-500 focus:outline-none" required />
              </div>
          </div>
          <div className="text-center mt-8">
              <button type="submit" className="bg-cyan-500 text-slate-900 font-bold py-3 px-8 rounded-md hover:bg-cyan-400 transition-all duration-300 shadow-lg shadow-cyan-500/20 transform hover:scale-105">Estabilizar Puente</button>
          </div>
      </form>
      <style>{`.animate-shake { animation: shake 0.5s cubic-bezier(.36,.07,.19,.97) both; } @keyframes shake { 10%, 90% { transform: translate3d(-1px, 0, 0); } 20%, 80% { transform: translate3d(2px, 0, 0); } 30%, 50%, 70% { transform: translate3d(-4px, 0, 0); } 40%, 60% { transform: translate3d(4px, 0, 0); } }`}</style>
    </div>
  );
};


// From components/EndScreen.tsx
interface EndScreenProps {
  success: boolean;
  onRestart: () => void;
}

const EndScreen: React.FC<EndScreenProps> = ({ success, onRestart }) => {
  return (
    <div className="bg-slate-800/50 backdrop-blur-sm border border-cyan-500/30 rounded-lg p-8 text-center shadow-2xl shadow-cyan-500/10 animate-fade-in">
      {success ? (
        <>
          <h1 className="text-4xl font-bold text-green-400 mb-4 font-orbitron">¡MISIÓN CUMPLIDA!</h1>
          <p className="text-slate-300 text-lg leading-relaxed mb-8">
            El puente es inquebrantable. Tu dominio de la estática y el torque ha salvado a la colonia. La humanidad te lo agradece, Ingeniero/a.
          </p>
          <img src="https://picsum.photos/seed/success/600/300" alt="Futuristic bridge" className="rounded-lg mx-auto mb-8" />
        </>
      ) : (
        <>
          <h1 className="text-4xl font-bold text-red-500 mb-4 font-orbitron">FALLO CATASTRÓFICO</h1>
          <p className="text-slate-300 text-lg leading-relaxed mb-8">
            El puente ha colapsado bajo la tensión. Los principios de la estática no fueron aplicados correctamente. La colonia está en peligro. Debes reintentar tu diseño.
          </p>
           <img src="https://picsum.photos/seed/failure/600/300" alt="Collapsed structure" className="rounded-lg mx-auto mb-8 filter grayscale" />
        </>
      )}
      <button
        onClick={onRestart}
        className="bg-cyan-500 text-slate-900 font-bold py-3 px-8 rounded-md hover:bg-cyan-400 transition-all duration-300 shadow-lg shadow-cyan-500/20 hover:shadow-cyan-400/40 transform hover:scale-105"
      >
        {success ? 'Iniciar Nueva Misión' : 'Reintentar Diseño'}
      </button>
    </div>
  );
};


// From App.tsx
const App: React.FC = () => {
  const [gamePhase, setGamePhase] = useState<GamePhase>(GamePhase.Intro);
  const [teamNumber, setTeamNumber] = useState<number>(0);

  useEffect(() => {
    setTeamNumber(Math.floor(Math.random() * 900) + 100);
  }, []);

  const advanceToPhase = useCallback((phase: GamePhase) => {
    setGamePhase(phase);
  }, []);

  const renderPhase = () => {
    switch (gamePhase) {
      case GamePhase.Intro:
        return (
          <PhaseIntro
            title="Misión: Puente Estelar INA-73"
            narrative={`Año 2147. La humanidad ha colonizado el planeta Kepler-186f. Pero sus cañones geológicos son un peligro constante. Eres parte del Equipo de Ingeniería N° ${teamNumber}, con la misión de diseñar un puente inquebrantable para la supervivencia de los colonos. Tu entrenamiento comienza ahora.`}
            buttonText="Iniciar Fase I"
            onNext={() => advanceToPhase(GamePhase.Phase1)}
          />
        );
      case GamePhase.Phase1:
        return <Phase1Seesaw onComplete={() => advanceToPhase(GamePhase.Phase1End)} teamNumber={teamNumber} />;
      case GamePhase.Phase1End:
         return (
          <PhaseIntro
            title="Fase I Completada: El Balancín Espacial"
            narrative="Has dominado el principio básico del equilibrio: el torque. El torque es una 'fuerza de giro' que depende de la fuerza aplicada y la distancia al punto de giro (fulcro). Para lograr el equilibrio, la suma de todos los torques debe ser cero (Στ = 0)."
            buttonText="Iniciar Fase II"
            onNext={() => advanceToPhase(GamePhase.Phase2)}
          />
        );
      case GamePhase.Phase2:
        return <Phase2FBD onComplete={() => advanceToPhase(GamePhase.Phase2End)} teamNumber={teamNumber} />;
      case GamePhase.Phase2End:
         return (
          <PhaseIntro
            title="Fase II Completada: Lenguaje de Ingenieros"
            narrative="Excelente. Has construido un Diagrama de Cuerpo Libre (DCL). Este diagrama es crucial para visualizar todas las fuerzas que actúan sobre un objeto. Las flechas hacia abajo representan pesos (fuerzas), y la flecha hacia arriba es la 'fuerza normal' o de reacción del soporte."
            buttonText="Iniciar Fase III"
            onNext={() => advanceToPhase(GamePhase.Phase3)}
          />
        );
      case GamePhase.Phase3:
        // FIX: Corrected typo in function call from `advanceToTPhase` to `advanceToPhase`.
        return <Phase3Quiz onComplete={() => advanceToPhase(GamePhase.Phase3End)} teamNumber={teamNumber} />;
       case GamePhase.Phase3End:
         return (
          <PhaseIntro
            title="Fase III Completada: Principios Inquebrantables"
            narrative="Tu conocimiento de los principios fundamentales es sólido. Has demostrado que entiendes las dos condiciones del equilibrio estático: la suma de todas las fuerzas es cero (ΣF = 0) y la suma de todos los torques es cero (Στ = 0). Estás listo para el desafío final."
            buttonText="Iniciar Fase IV"
            onNext={() => advanceToPhase(GamePhase.Phase4)}
          />
        );
      case GamePhase.Phase4:
        return <Phase4Bridge onComplete={(success) => advanceToPhase(success ? GamePhase.EndSuccess : GamePhase.EndFailure)} teamNumber={teamNumber} />;
      case GamePhase.EndSuccess:
        return <EndScreen success={true} onRestart={() => advanceToPhase(GamePhase.Intro)} />;
      case GamePhase.EndFailure:
        return <EndScreen success={false} onRestart={() => advanceToPhase(GamePhase.Intro)} />;
      default:
        return <div>Fase desconocida</div>;
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-5xl mx-auto">
        {renderPhase()}
      </div>
    </div>
  );
};


// Original index.tsx content
const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);