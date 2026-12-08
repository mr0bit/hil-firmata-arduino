import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  Usb,
  X,
  Zap,
} from 'lucide-react';
import { BOARD_LIST, BoardSpec } from '../data/boards';
import { BoardId, ServerPortInfo, WizardState } from '../types/due';
import { WizardManualGraphic } from './WizardManualGraphic';

interface SetupWizardProps {
  open: boolean;
  step: 1 | 2 | 3;
  boardSpec: BoardSpec;
  autoDetectedBoardId: BoardId | null;
  wizardState: WizardState;
  serialSupported: boolean;
  step1Verified: boolean;
  step2Flashed: boolean;
  smartJumpedToStep2: boolean;
  detectedPort: ServerPortInfo | null;
  onSelectBoard: (boardId: BoardId) => void;
  onStepChange: (step: 1 | 2 | 3) => void;
  onClose: () => void;
  onContinueDemo: () => void;
  onVerifyStep1: () => Promise<{ ok: boolean; error?: string; port?: ServerPortInfo | null }>;
  onFlashStep2: (
    onProgress: (pct: number, stage: string) => void
  ) => Promise<{ ok: boolean; error?: string; needsPortGrant?: boolean; notice?: string }>;
  onAuthorizeStep2: () => Promise<{
    ok: boolean;
    error?: string;
    needsPortGrant?: boolean;
    dismissed?: boolean;
  }>;
  onFinishWizard: () => void;
}

interface CalloutHotspot {
  key: 'A' | 'B' | 'C';
  label: string;
  xPct: number;
  yPct: number;
}

function getStep1Callouts(boardId: BoardId): CalloutHotspot[] {
  if (boardId === 'due') {
    return [
      { key: 'A', label: 'Programming Port', xPct: 36, yPct: 50 },
      { key: 'B', label: 'Micro-USB Cable', xPct: 21, yPct: 71 },
      { key: 'C', label: 'Native USB (Skip)', xPct: 47, yPct: 67 },
    ];
  }
  if (boardId === 'mega') {
    return [
      { key: 'A', label: 'USB Type-B Port', xPct: 36, yPct: 44 },
      { key: 'B', label: 'USB-B Data Cable', xPct: 24, yPct: 68 },
      { key: 'C', label: '16U2 USB Bridge', xPct: 48, yPct: 41 },
    ];
  }
  return [
    { key: 'A', label: 'USB Type-B Port', xPct: 40, yPct: 44 },
    { key: 'B', label: 'USB-B Data Cable', xPct: 24, yPct: 68 },
    { key: 'C', label: '16U2 USB Bridge', xPct: 52, yPct: 41 },
  ];
}

function getStep2Callouts(boardId: BoardId): CalloutHotspot[] {
  if (boardId === 'due') {
    return [
      { key: 'A', label: 'StandardFirmata v2.5+', xPct: 27, yPct: 31 },
      { key: 'B', label: '57600 Baud USB Link', xPct: 42, yPct: 77 },
      { key: 'C', label: 'TX / RX Activity LEDs', xPct: 57, yPct: 62 },
    ];
  }
  if (boardId === 'mega') {
    return [
      { key: 'A', label: 'StandardFirmata v2.5+', xPct: 24, yPct: 28 },
      { key: 'B', label: '57600 Baud USB Link', xPct: 30, yPct: 78 },
      { key: 'C', label: 'TX / RX Activity LEDs', xPct: 58, yPct: 56 },
    ];
  }
  return [
    { key: 'A', label: 'StandardFirmata v2.5+', xPct: 29, yPct: 31 },
    { key: 'B', label: '57600 Baud USB Link', xPct: 36, yPct: 76 },
    { key: 'C', label: 'TX / RX Activity LEDs', xPct: 66, yPct: 58 },
  ];
}

interface ChecklistItem {
  text: string;
  done: boolean;
  warn: boolean;
  warnTitle?: string;
}

const DependencyChecklist: React.FC<{ items: ChecklistItem[] }> = ({ items }) => (
  <ul className="space-y-2.5 pt-1">
    {items.map((item, idx) => (
      <li
        key={idx}
        className={`flex items-start gap-2.5 text-xs transition-all duration-200 ${
          item.done
            ? 'font-semibold text-slate-900'
            : item.warn
              ? 'font-medium text-amber-900'
              : 'text-slate-400'
        }`}
      >
        {item.done ? (
          <span className="mt-0.5 w-4 h-4 rounded-full bg-[#10B981] text-white inline-flex items-center justify-center shrink-0">
            <Check className="w-2.5 h-2.5 stroke-[3]" />
          </span>
        ) : item.warn ? (
          <span
            title={item.warnTitle}
            className="mt-0.5 w-4 h-4 rounded-full bg-amber-100 border-[1.5px] border-amber-500 text-amber-800 text-[10px] font-mono font-bold inline-flex items-center justify-center shrink-0"
          >
            ?
          </span>
        ) : (
          <span className="mt-0.5 w-4 h-4 rounded-full border-[1.5px] border-slate-300 inline-block shrink-0" />
        )}
        <span>{item.text}</span>
      </li>
    ))}
  </ul>
);

export const SetupWizard: React.FC<SetupWizardProps> = ({
  open,
  step,
  boardSpec,
  autoDetectedBoardId,
  wizardState,
  serialSupported,
  step1Verified,
  step2Flashed,
  smartJumpedToStep2,
  detectedPort,
  onSelectBoard,
  onStepChange,
  onClose,
  onContinueDemo,
  onVerifyStep1,
  onFlashStep2,
  onAuthorizeStep2,
  onFinishWizard,
}) => {
  const [hoveredCallout, setHoveredCallout] = useState<'A' | 'B' | 'C' | null>(null);

  const [checkingStep1, setCheckingStep1] = useState(false);
  const [step1Error, setStep1Error] = useState<string | null>(null);

  const [flashing, setFlashing] = useState(false);
  const [authorizing, setAuthorizing] = useState(false);
  const [flashPct, setFlashPct] = useState(0);
  const [flashStage, setFlashStage] = useState('Preparing flash...');
  const [needsPortGrant, setNeedsPortGrant] = useState(false);
  const [step2Notice, setStep2Notice] = useState<string | null>(null);
  const [step2Error, setStep2Error] = useState<string | null>(null);

  if (!open) return null;

  const canAdvance =
    (step === 1 && step1Verified) ||
    (step === 2 && step2Flashed);

  const handleCheckConnection = async () => {
    setCheckingStep1(true);
    setStep1Error(null);
    const res = await onVerifyStep1();
    setCheckingStep1(false);
    if (!res.ok) {
      setStep1Error(res.error || 'Connection verification failed.');
    }
  };

  const handleFlashFirmata = async () => {
    setFlashing(true);
    setFlashPct(5);
    setFlashStage('Connecting to backend flasher...');
    setStep2Notice(null);
    setStep2Error(null);

    const res = await onFlashStep2((pct, stage) => {
      setFlashPct(pct);
      setFlashStage(stage);
    });

    setFlashing(false);
    if (res.ok) {
      setNeedsPortGrant(false);
      return;
    }
    if (res.needsPortGrant) {
      setNeedsPortGrant(true);
      setStep2Notice(
        res.notice ||
          'StandardFirmata flashed successfully! Authorize the USB port below to verify the 0xF9 handshake.'
      );
    } else {
      setStep2Error(res.error || 'Firmata flashing failed.');
    }
  };

  const handleAuthorizeUsb = async () => {
    setAuthorizing(true);
    setStep2Error(null);
    setStep2Notice('Waiting for USB port selection and 0xF9 Firmata handshake...');
    const res = await onAuthorizeStep2();
    setAuthorizing(false);
    if (res.ok) {
      setNeedsPortGrant(false);
      setStep2Notice(null);
      return;
    }
    if (res.dismissed) {
      setStep2Notice(
        res.error ||
          'No port was selected in the browser prompt. Click again and select your Arduino port.'
      );
    } else {
      setStep2Notice(null);
      setStep2Error(res.error || '0xF9 verification failed.');
    }
  };

  const callouts =
    step === 1 ? getStep1Callouts(boardSpec.id) : getStep2Callouts(boardSpec.id);

  const isInsecureOrigin = typeof window !== 'undefined' && !window.isSecureContext;
  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const browserWarn = !serialSupported || wizardState === 'UNSUPPORTED_BROWSER';
  const hasAnyUsbPort = Boolean(detectedPort);

  const step1Checklist: ChecklistItem[] = [
    {
      text: 'Compatible Browser (Chrome, Edge, or Opera)',
      done: step1Verified || !browserWarn,
      warn: !step1Verified && browserWarn,
      warnTitle: 'Web Serial unavailable on this browser or plain HTTP origin — see troubleshooting below',
    },
    {
      text:
        boardSpec.id === 'due'
          ? 'Arduino Due plugged into Programming USB port'
          : `${boardSpec.name} plugged into USB Type-B port`,
      done: step1Verified,
      warn: !step1Verified,
      warnTitle:
        boardSpec.id === 'due' && detectedPort?.isNativePort
          ? `Native USB (${detectedPort.address}) detected — move cable to Programming Port (A)`
          : 'USB port not verified yet — connect board and click Check Connection',
    },
    {
      text:
        boardSpec.id === 'due'
          ? 'Data-capable Micro-USB cable detected'
          : 'Data-capable USB Type-B cable detected',
      done: step1Verified || hasAnyUsbPort,
      warn: !step1Verified && !hasAnyUsbPort,
      warnTitle: 'No USB serial port detected yet — check cable and click Check Connection',
    },
  ];

  const step2Checklist: ChecklistItem[] = [
    {
      text:
        boardSpec.id === 'due'
          ? 'Programming Port USB link verified'
          : `${boardSpec.shortName} USB serial link verified`,
      done: step1Verified,
      warn: !step1Verified,
      warnTitle: 'Verify USB connection in Step 1 first',
    },
    {
      text: 'StandardFirmata v2.5+ firmware verified (0xF9)',
      done: step2Flashed,
      warn: !step2Flashed,
      warnTitle: 'Board requires StandardFirmata v2.5+ — click Flash Firmata below',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`${boardSpec.name} Setup Manual`}
    >
      <div className="w-full max-w-3xl bg-white border border-[#E2E8F0] rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Technical Manual Header */}
        <div className="px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-white">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="font-mono text-xs font-bold tracking-widest uppercase text-[#0F172A]">
              {boardSpec.name.toUpperCase()} SETUP MANUAL
            </span>
            <span className="px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 font-mono text-[11px] font-semibold text-slate-600">
              Step {step} of 3
            </span>
            {wizardState === 'UNSUPPORTED_BROWSER' && (
              <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 font-mono text-[11px] font-semibold text-amber-800">
                UNSUPPORTED_BROWSER
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Board Switcher Pills */}
            <div className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 border border-slate-200">
              {BOARD_LIST.map((b) => {
                const active = b.id === boardSpec.id;
                const isAuto = autoDetectedBoardId === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      setStep1Error(null);
                      setStep2Error(null);
                      onSelectBoard(b.id);
                    }}
                    className={`px-2 py-1 rounded-md text-[11px] font-mono font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                      active
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {isAuto && <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" title="Auto-detected" />}
                    <span>{b.shortName}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close setup wizard"
              className="h-7 w-7 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {step < 3 ? (
          <div className="grid grid-cols-1 md:grid-cols-11 min-h-[380px]">
            {/* Left Column (55%) */}
            <div className="md:col-span-6 bg-[#F8FAFC] workbench-grid border-b md:border-b-0 md:border-r border-slate-200 p-4 flex flex-col justify-between">
              <div className="relative flex-1 flex items-center justify-center min-h-[250px]">
                <WizardManualGraphic boardId={boardSpec.id} step={step} />

                {callouts.map((c) => {
                  const isActive = hoveredCallout === c.key;
                  return (
                    <button
                      key={c.key}
                      type="button"
                      onMouseEnter={() => setHoveredCallout(c.key)}
                      onMouseLeave={() => setHoveredCallout(null)}
                      style={{ left: `${c.xPct}%`, top: `${c.yPct}%` }}
                      title={c.label}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#D95D39] text-white font-mono text-xs font-bold flex items-center justify-center border-2 border-white transition-transform cursor-default ${
                        isActive ? 'scale-125 ring-2 ring-[#D95D39]/50' : ''
                      }`}
                    >
                      {c.key}
                    </button>
                  );
                })}
              </div>

              {/* Legend Pills */}
              <div className="pt-3 flex flex-wrap items-center gap-1.5 justify-center">
                {callouts.map((c) => {
                  const isActive = hoveredCallout === c.key;
                  return (
                    <span
                      key={c.key}
                      onMouseEnter={() => setHoveredCallout(c.key)}
                      onMouseLeave={() => setHoveredCallout(null)}
                      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full border text-[11px] font-mono transition-colors cursor-default ${
                        isActive
                          ? 'bg-orange-50 border-[#D95D39] text-[#9A3412]'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full bg-[#D95D39] text-white text-[10px] font-bold inline-flex items-center justify-center">
                        {c.key}
                      </span>
                      <span>{c.label}</span>
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Right Column (45%) */}
            <div className="md:col-span-5 p-5 flex flex-col justify-between bg-white">
              {step === 1 ? (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      1. Hardware &amp; USB Verification
                    </h2>
                    {boardSpec.id === 'due' ? (
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        Plug a data-capable Micro-USB cable into the{' '}
                        <strong className="text-slate-900">Programming Port (A)</strong> next to the
                        barrel jack—not the Native USB port (C).
                      </p>
                    ) : (
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        Plug a data-capable USB Type-B cable into your{' '}
                        <strong className="text-slate-900">{boardSpec.name} (A)</strong>. Click{' '}
                        <strong>Check Connection</strong> to auto-detect the board.
                      </p>
                    )}
                  </div>

                  <DependencyChecklist items={step1Checklist} />

                  {serialSupported &&
                    !step1Verified &&
                    !step1Error &&
                    boardSpec.id === 'due' &&
                    detectedPort?.isNativePort &&
                    !detectedPort?.isProgrammingPort && (
                      <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] leading-relaxed text-amber-900">
                        <strong>Native USB ({detectedPort.address}) detected</strong> — move the cable
                        to the <strong>Programming Port (A)</strong> next to the barrel jack, then
                        click <strong>Check Connection</strong>.
                      </div>
                    )}

                  {(!serialSupported || wizardState === 'UNSUPPORTED_BROWSER') && (
                    <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-[11px] leading-relaxed text-amber-950 space-y-1.5">
                      <div className="flex items-center gap-1.5 font-semibold text-amber-900">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>
                          {isInsecureOrigin
                            ? 'Troubleshooting: Web Serial blocked on plain HTTP LAN'
                            : 'Troubleshooting: Browser lacks Web Serial API'}
                        </span>
                      </div>
                      {isInsecureOrigin ? (
                        <p className="text-amber-900">
                          You opened <code className="font-mono bg-amber-100 px-1 rounded">{currentOrigin}</code> over plain HTTP. Browsers only allow{' '}
                          <code className="font-mono">navigator.serial</code> on{' '}
                          <code className="font-mono font-semibold">http://localhost:3000</code> or{' '}
                          <code className="font-mono font-semibold">https://</code>.
                        </p>
                      ) : (
                        <p className="text-amber-900">
                          This browser does not expose <code className="font-mono">navigator.serial</code> (Firefox/Safari/embedded views are unsupported).
                        </p>
                      )}
                      <ul className="list-disc pl-4 space-y-0.5 text-amber-900">
                        <li>
                          <strong>On this PC:</strong> open{' '}
                          <a
                            href="http://localhost:3000"
                            className="font-mono underline font-semibold text-[#005C7A] hover:text-[#00445b]"
                          >
                            http://localhost:3000
                          </a>{' '}
                          in Chrome or Edge.
                        </li>
                        <li>
                          <strong>From a LAN device:</strong> click{' '}
                          <strong>Continue in Demo Mode</strong> below to test the UI.
                        </li>
                      </ul>
                    </div>
                  )}

                  {step1Error && serialSupported && (
                    <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] leading-relaxed text-amber-900">
                      {step1Error}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    {smartJumpedToStep2 && !step2Flashed && (
                      <div className="mb-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-medium text-amber-800">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>Board detected — Firmata v2.5+ firmware required.</span>
                      </div>
                    )}
                    <h2 className="text-base font-bold text-slate-900">
                      2. Server-Side Firmata Flashing
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      The server will compile and push{' '}
                      <strong className="font-mono text-slate-900">StandardFirmata v2.5+</strong>{' '}
                      to your <strong className="text-slate-900">{boardSpec.name}</strong> (
                      <strong className="font-mono">57600</strong> baud) automatically—no Arduino IDE
                      needed.
                    </p>
                  </div>

                  <DependencyChecklist items={step2Checklist} />

                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5 text-[11px] font-mono text-slate-600 space-y-1">
                    <div>
                      Target Board:{' '}
                      <strong className="text-slate-900">
                        {boardSpec.name} ({detectedPort?.address || 'Auto USB'})
                      </strong>
                    </div>
                    <div>
                      FQBN: <strong className="text-slate-900">{boardSpec.fqbn}</strong>
                    </div>
                  </div>

                  {step2Notice && !step2Flashed && (
                    <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-[11px] leading-relaxed text-emerald-900 flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5 stroke-[2.5]" />
                      <span>{step2Notice}</span>
                    </div>
                  )}

                  {step2Error && (
                    <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-[11px] leading-relaxed text-red-800">
                      {step2Error}
                    </div>
                  )}
                </div>
              )}

              {/* Dedicated Step CTA */}
              <div className="pt-4">
                {step === 1 ? (
                  step1Verified ? (
                    <div className="w-full py-2.5 px-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-center gap-2">
                      <Check className="w-4 h-4 text-[#10B981] stroke-[2.5]" />
                      <span>
                        Hardware &amp; Port Verified
                        {detectedPort?.address ? ` (${detectedPort.address})` : ''}
                      </span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleCheckConnection()}
                      disabled={checkingStep1}
                      className="w-full h-10 px-4 rounded-lg bg-[#D95D39] hover:bg-[#c24d2b] disabled:opacity-80 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      {checkingStep1 ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Checking USB ports...</span>
                        </>
                      ) : (
                        <>
                          <Usb className="w-4 h-4" />
                          <span>Check Connection</span>
                        </>
                      )}
                    </button>
                  )
                ) : step2Flashed ? (
                  <div className="w-full py-2.5 px-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#10B981] text-white inline-flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                    <div>
                      <div className="text-xs font-bold text-emerald-950">Firmata flashed</div>
                      <div className="text-[11px] font-mono text-emerald-700">
                        StandardFirmata v2.5+ verified at 57600 baud
                      </div>
                    </div>
                  </div>
                ) : needsPortGrant ? (
                  <button
                    type="button"
                    onClick={() => void handleAuthorizeUsb()}
                    disabled={authorizing}
                    className="w-full h-10 px-4 rounded-lg bg-[#005C7A] hover:bg-[#004a63] disabled:opacity-80 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    {authorizing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Authorizing USB &amp; Verifying 0xF9...</span>
                      </>
                    ) : (
                      <>
                        <Usb className="w-4 h-4" />
                        <span>Authorize USB &amp; Verify (0xF9)</span>
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleFlashFirmata()}
                    disabled={flashing}
                    className="relative w-full h-10 px-4 rounded-lg bg-[#D95D39] hover:bg-[#c24d2b] disabled:opacity-90 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 overflow-hidden transition-colors cursor-pointer"
                  >
                    {flashing && (
                      <span
                        className="absolute inset-y-0 left-0 bg-black/15 transition-all duration-300"
                        style={{ width: `${flashPct}%` }}
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-2">
                      {flashing ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Flashing StandardFirmata... {flashPct}%</span>
                        </>
                      ) : (
                        <>
                          <Zap className="w-4 h-4" />
                          <span>Flash Firmata</span>
                        </>
                      )}
                    </span>
                  </button>
                )}

                {step === 2 && flashing && (
                  <p className="mt-1.5 text-[11px] font-mono text-slate-500 text-center truncate">
                    {flashStage}
                  </p>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* Step 3: Centered Single-Column Hero Completion Screen */
          <div className="px-8 py-8 flex flex-col items-center text-center bg-white">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              You&apos;re ready
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Your {boardSpec.name} is connected and running StandardFirmata v2.5+.
            </p>

            <div className="my-5 w-full max-w-sm rounded-xl bg-[#F8FAFC] workbench-grid border border-slate-200 p-4 flex items-center justify-center">
              <WizardManualGraphic boardId={boardSpec.id} step={3} />
            </div>

            <button
              type="button"
              onClick={onFinishWizard}
              className="h-10 px-6 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <span>Start Controlling Board</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onContinueDemo}
            className="text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
          >
            Continue in Demo Mode
          </button>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1.5 mr-1">
              {[1, 2, 3].map((idx) => (
                <span
                  key={idx}
                  className={`h-2 rounded-full transition-all ${
                    step === idx
                      ? 'w-5 bg-[#0F172A]'
                      : idx < step
                        ? 'w-2 bg-[#10B981]'
                        : 'w-2 bg-slate-300'
                  }`}
                />
              ))}
            </div>

            {step > 1 && (
              <button
                type="button"
                onClick={() => onStepChange((step - 1) as 1 | 2 | 3)}
                className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            )}

            {step < 3 && (
              <button
                type="button"
                disabled={!canAdvance}
                onClick={() => onStepChange((step + 1) as 1 | 2 | 3)}
                className={`h-8 px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors ${
                  canAdvance
                    ? 'bg-[#0F172A] hover:bg-slate-800 text-white cursor-pointer'
                    : 'bg-slate-300 text-slate-500 opacity-40 cursor-not-allowed'
                }`}
              >
                <span>Next Step</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
