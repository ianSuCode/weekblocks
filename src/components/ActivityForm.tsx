import React, { useContext, useState } from 'react';
import AppContext from '../context/app-context';
import type { Activity } from '../types';

interface ActivityFormProps {
  initialData: Activity | null;
  onSubmit: (activity: Activity) => void;
}

const ActivityForm: React.FC<ActivityFormProps> = ({
  initialData,
  onSubmit,
}) => {
  const { colorMap, minuteStep } = useContext(AppContext);
  const [formData, setFormData] = useState<Activity>(
    initialData || {
      id: -1,
      title: '',
      desc: '',
      address: '',
      minutes: 30,
      color: 'blue',
    }
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData) return;
    // The schedule grid works in steps of `minuteStep` minutes.
    const minutes = Math.max(
      minuteStep,
      Math.round((formData.minutes || 0) / minuteStep) * minuteStep
    );
    onSubmit({ ...formData, minutes });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700">Title</label>
        <input
          type="text"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2"
          required
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700">
          Description
        </label>
        <textarea
          value={formData.desc}
          onChange={(e) => setFormData({ ...formData, desc: e.target.value })}
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2"
          rows={3}
          required
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700">
          Address
        </label>
        <input
          type="text"
          value={formData.address}
          onChange={(e) =>
            setFormData({ ...formData, address: e.target.value })
          }
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2"
          required
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700">
          Duration (minutes)
        </label>
        <input
          type="number"
          value={formData.minutes}
          onChange={(e) =>
            setFormData({ ...formData, minutes: parseInt(e.target.value) })
          }
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2"
          min={minuteStep}
          step={minuteStep}
          required
        />
      </div>
      <div>
        <span className="block text-sm font-medium text-gray-700">Color</span>
        <div className="mt-2 flex gap-2">
          {Object.entries(colorMap).map(([name, className]) => (
            <button
              key={name}
              type="button"
              title={name}
              aria-label={name}
              onClick={() => setFormData({ ...formData, color: name })}
              className={`${className} h-8 w-8 rounded-full border-2 ${
                formData.color === name ? 'border-gray-800' : 'border-transparent'
              }`}
            />
          ))}
        </div>
      </div>
      <div className="flex justify-end space-x-3 mt-6">
        <button
          type="submit"
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          Submit
        </button>
      </div>
    </form>
  );
};

export default ActivityForm;
