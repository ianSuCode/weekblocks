import { useState } from 'react';
import ActivityList from './components/ActivityList';
import WeeklySchedule from './components/WeeklySchedule';
import './App.css';
import type { Activity } from './types';
import AppContext from './context/app-context';
import { Dialog, DialogBackdrop, DialogPanel } from '@headlessui/react';

const START_HOUR = 6; // 6 AM in minutes
const DAY_HOUR_COUNT = 14; // 6 AM to 8 PM
const DAYS_OF_WEEK = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MINUTE_STEP = 5;

function App() {
  const [newlyAddedActivity, setNewlyAddedActivity] = useState<Activity | null>(
    null
  );

  const handleAddToSchedule = (activity: Activity) => {
    setNewlyAddedActivity(activity);
  };
  const [open, setOpen] = useState(false);

  return (
    <AppContext.Provider
      value={{
        startHour: START_HOUR,
        dayHourCount: DAY_HOUR_COUNT,
        daysOfWeek: DAYS_OF_WEEK,
        minuteStep: MINUTE_STEP,
        colorMap: {
          green: 'bg-green-200',
          blue: 'bg-blue-200',
          red: 'bg-red-200',
          yellow: 'bg-yellow-200',
          purple: 'bg-purple-200',
        },
      }}
    >
      <div className="flex flex-col h-screen">
        <header className="bg-white shadow-sm p-2 flex">
          <h1 className="text-2xl font-bold text-gray-800 flex-grow">
            Weekly Schedule
          </h1>
          <button onClick={() => setOpen(true)}>
            <svg
              className="w-[28px] h-[28px] text-blue-800"
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                fillRule="evenodd"
                d="M11 4.717c-2.286-.58-4.16-.756-7.045-.71A1.99 1.99 0 0 0 2 6v11c0 1.133.934 2.022 2.044 2.007 2.759-.038 4.5.16 6.956.791V4.717Zm2 15.081c2.456-.631 4.198-.829 6.956-.791A2.013 2.013 0 0 0 22 16.999V6a1.99 1.99 0 0 0-1.955-1.993c-2.885-.046-4.76.13-7.045.71v15.081Z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </header>
        <main className="flex-1 overflow-auto">
          <WeeklySchedule newlyAddedActivity={newlyAddedActivity} />
        </main>
      </div>
      <Dialog open={open} onClose={setOpen} className="relative z-10">
        <DialogBackdrop
          transition
          className="fixed inset-0 bg-gray-500/75 transition-opacity data-closed:opacity-0 data-enter:duration-300 data-enter:ease-out data-leave:duration-200 data-leave:ease-in"
        />
        <div className="fixed inset-0 z-10 w-screen overflow-y-auto">
          <div className="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
            <DialogPanel
              transition
              className="relative transform overflow-hidden rounded-lg bg-white text-left shadow-xl transition-all data-closed:translate-y-4 data-closed:opacity-0 data-enter:duration-300 data-enter:ease-out data-leave:duration-200 data-leave:ease-in sm:my-8 sm:w-full sm:max-w-lg data-closed:sm:translate-y-0 data-closed:sm:scale-95"
            >
              <button
                className="ms-4 absolute right-[12px] top-[16px]"
                onClick={() => setOpen(false)}
              >
                <svg
                  className="w-[28px] h-[28px] text-red-600"
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    fillRule="evenodd"
                    d="M2 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10S2 17.523 2 12Zm7.707-3.707a1 1 0 0 0-1.414 1.414L10.586 12l-2.293 2.293a1 1 0 1 0 1.414 1.414L12 13.414l2.293 2.293a1 1 0 0 0 1.414-1.414L13.414 12l2.293-2.293a1 1 0 0 0-1.414-1.414L12 10.586 9.707 8.293Z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>
              <ActivityList onAddToSchedule={handleAddToSchedule} />
            </DialogPanel>
          </div>
        </div>
      </Dialog>
    </AppContext.Provider>
  );
}

export default App;
