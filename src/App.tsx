import React, { useState } from 'react';
import { useDueBoard } from './hooks/useDueBoard';
import { PinInspector } from './components/PinInspector';
import { SafetyGuardrails } from './components/SafetyGuardrails';
import { SerialConsole } from './components/SerialConsole';
import { SetupWizard } from './components/SetupWizard';
import { TopBar } from './components/TopBar';
import { WatchlistPanel } from './components/WatchlistPanel';
import { WorkbenchCanvas } from './components/WorkbenchCanvas';

export function App(): React.ReactElement {
  const board = useDueBoard();
  const [consoleExpanded, setConsoleExpanded] = useState(true);

  const selectedPin = board.selectedPinId
    ? board.boardSpec.pinById.get(board.selectedPinId) ?? null
    : null;

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#F8FAFC]">
      <TopBar
        boardSpec={board.boardSpec}
        autoDetectedBoardId={board.autoDetectedBoardId}
        onSelectBoard={board.selectBoard}
        connectionStatus={board.connectionStatus}
        portLabel={board.portLabel}
        firmwareLabel={board.firmwareLabel}
        baudRate={board.baudRate}
        onBaudRateChange={board.setBaudRate}
        onConnect={() => void board.connectSerial()}
        onDisconnect={() => void board.disconnectSerial()}
        onOpenSetupGuide={board.openSetupWizard}
        demoMode={board.demoMode}
        onToggleDemo={board.toggleDemoMode}
        onResetBoard={() => void board.triggerBoardReset()}
      />

      <SafetyGuardrails
        serialSupported={board.serialSupported}
        connectionStatus={board.connectionStatus}
        demoMode={board.demoMode}
        onEnableDemo={() => board.toggleDemoMode(true)}
        onReconnect={() => void board.reconnectSerial()}
        onDismissDisconnect={board.dismissDisconnect}
      />

      <WorkbenchCanvas
        spec={board.boardSpec}
        pinStates={board.pinStates}
        selectedPinId={board.selectedPinId}
        watchlist={board.watchlist}
        isBoardPowered={board.isBoardPowered}
        txActive={board.txActive}
        rxActive={board.rxActive}
        resetPressed={board.resetPressed}
        onSelectPin={(pin) => board.setSelectedPinId(pin.id)}
        onResetClick={() => void board.triggerBoardReset()}
        consoleExpanded={consoleExpanded}
      >
        <aside
          className="absolute top-3 right-3 z-20 flex flex-col gap-3 transition-all duration-150"
          style={{
            maxHeight: consoleExpanded ? 'calc(100% - 11rem)' : 'calc(100% - 3.25rem)',
          }}
        >
          <PinInspector
            spec={board.boardSpec}
            pin={selectedPin}
            state={selectedPin ? board.pinStates[selectedPin.id] : undefined}
            isWatched={selectedPin ? board.watchlist.includes(selectedPin.id) : false}
            demoMode={board.demoMode}
            onToggleWatchlist={board.toggleWatchlistPin}
            onChangeMode={(pinId, mode) => void board.setPinMode(pinId, mode)}
            onChangeValue={(pinId, value) => void board.setPinValue(pinId, value)}
            onPulse500ms={(pinId) => void board.pulsePin500ms(pinId)}
            onToggleDacSine={board.toggleDacSine}
            onResetEdgeCounter={board.resetEdgeCounter}
            onToggleSimInput={board.toggleSimulatedInput}
          />

          <WatchlistPanel
            spec={board.boardSpec}
            watchlist={board.watchlist}
            pinStates={board.pinStates}
            selectedPinId={board.selectedPinId}
            onSelectPin={(pinId) => board.setSelectedPinId(pinId)}
            onRemovePin={board.toggleWatchlistPin}
            onClearAll={board.clearWatchlist}
            onChangeValue={(pinId, value) => void board.setPinValue(pinId, value)}
          />
        </aside>
      </WorkbenchCanvas>

      <SerialConsole
        logs={board.logs}
        expanded={consoleExpanded}
        onToggleExpand={() => setConsoleExpanded((v) => !v)}
        onClear={board.clearLogs}
      />

      <SetupWizard
        open={board.wizardOpen}
        step={board.wizardStep}
        boardSpec={board.boardSpec}
        autoDetectedBoardId={board.autoDetectedBoardId}
        wizardState={board.wizardState}
        serialSupported={board.serialSupported}
        step1Verified={board.step1Verified}
        step2Flashed={board.step2Flashed}
        smartJumpedToStep2={board.smartJumpedToStep2}
        detectedPort={board.detectedServerPort}
        onSelectBoard={board.selectBoard}
        onStepChange={board.setWizardStep}
        onClose={() => board.setWizardOpen(false)}
        onContinueDemo={() => {
          board.toggleDemoMode(true);
          board.setWizardOpen(false);
        }}
        onVerifyStep1={board.verifyHardwareStep1}
        onFlashStep2={board.flashFirmataStep2}
        onAuthorizeStep2={board.verifyFirmataHandshakeStep2}
        onFinishWizard={() => board.setWizardOpen(false)}
      />
    </div>
  );
}

export default App;
