import type { Settings } from '../types';
import { formatTime } from '../lib/format';
import Modal from './Modal';

interface SettingsDialogProps {
  settings: Settings;
  onChange: (settings: Settings) => void;
  onClose: () => void;
}

const hours = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

const SettingsDialog = ({
  settings,
  onChange,
  onClose,
}: SettingsDialogProps) => {
  const set = (patch: Partial<Settings>) => onChange({ ...settings, ...patch });
  const option = (h: number) => (
    <option key={h} value={h}>
      {formatTime(h * 60, settings.clock)}
    </option>
  );

  return (
    <Modal title="Settings" onClose={onClose}>
      <div className="space-y-4">
        <div>
          <div className="grid grid-cols-2 gap-3">
            <label className="field">
              <span>Day starts</span>
              <select
                value={settings.startHour}
                onChange={(e) => set({ startHour: Number(e.target.value) })}
              >
                {hours(0, settings.endHour - 1).map(option)}
              </select>
            </label>
            <label className="field">
              <span>Day ends</span>
              <select
                value={settings.endHour}
                onChange={(e) => set({ endHour: Number(e.target.value) })}
              >
                {hours(settings.startHour + 1, 24).map(option)}
              </select>
            </label>
          </div>
          <p className="mt-2 text-sm text-muted">
            Anything scheduled outside these hours stays visible.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="field">
            <span>Week starts on</span>
            <select
              value={settings.weekStart}
              onChange={(e) =>
                set({ weekStart: e.target.value === '0' ? 0 : 1 })
              }
            >
              <option value={1}>Monday</option>
              <option value={0}>Sunday</option>
            </select>
          </label>
          <label className="field">
            <span>Clock</span>
            <select
              value={settings.clock}
              onChange={(e) =>
                set({ clock: e.target.value === '12h' ? '12h' : '24h' })
              }
            >
              <option value="24h">24-hour</option>
              <option value="12h">12-hour</option>
            </select>
          </label>
        </div>
      </div>
    </Modal>
  );
};

export default SettingsDialog;
