import { useState, useContext } from 'react';
import {
  Dialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle,
} from '@headlessui/react';
import ActivityForm from './ActivityForm';
import type { Activity } from '../types';
import AppContext from '../context/app-context';

interface ActivityListProps {
  activities: Activity[];
  onChange: (activities: Activity[]) => void;
  onAddToSchedule: (activity: Activity) => void;
}

const ActivityList: React.FC<ActivityListProps> = ({
  activities,
  onChange,
  onAddToSchedule,
}) => {
  const { colorMap } = useContext(AppContext);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(
    null
  );

  const handleCreateClick = () => {
    setSelectedActivity(null);
    setIsModalOpen(true);
  };

  const handleClose = () => {
    setIsModalOpen(false);
    setSelectedActivity(null);
  };

  const handleSave = (activity: Activity) => {
    if (selectedActivity === null) {
      // Create a new activity
      onChange([...activities, { ...activity, id: Date.now() }]);
    } else {
      // Update an existing activity
      onChange(
        activities.map((a) => (a.id === selectedActivity.id ? activity : a))
      );
    }
    handleClose();
  };

  const handleDelete = (e: React.MouseEvent, activity: Activity) => {
    e.stopPropagation(); // Prevent triggering the parent div's onClick
    if (!window.confirm(`Delete "${activity.title}"?`)) return;
    onChange(activities.filter((a) => a.id !== activity.id));
  };

  const handleEditClick = (e: React.MouseEvent, activity: Activity) => {
    e.stopPropagation(); // Prevent triggering the parent div's onClick
    setSelectedActivity({ ...activity });
    setIsModalOpen(true);
  };

  const handleAddToSchedule = (e: React.MouseEvent, activity: Activity) => {
    e.stopPropagation(); // Prevent triggering the parent div's onClick
    onAddToSchedule({ ...activity });
  };

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 flex items-center">
        <h2 className="text-lg font-semibold flex-grow">Activity List</h2>
        <button onClick={handleCreateClick} className="me-[36px]" data-focus-return>
          <svg
            className="w-[28px] h-[28px] text-blue-600"
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            fill="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              fillRule="evenodd"
              d="M2 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10S2 17.523 2 12Zm11-4.243a1 1 0 1 0-2 0V11H7.757a1 1 0 1 0 0 2H11v3.243a1 1 0 1 0 2 0V13h3.243a1 1 0 1 0 0-2H13V7.757Z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-4">
        <div className="space-y-4 pb-4">
          {activities.length === 0 && (
            <p className="text-gray-500">No activities yet. Use + to add one.</p>
          )}
          {activities.map((activity) => (
            <div
              key={activity.id}
              className="rounded-lg border border-gray-200 p-4 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex items-center">
                <div
                  className={`${
                    colorMap[activity.color] ?? 'bg-gray-200'
                  } h-[24px] w-[24px] rounded-[12px] me-1`}
                ></div>
                <h3 className="text-lg font-semibold text-gray-800">
                  {activity.title}
                </h3>
              </div>
              <p className="mt-2 text-gray-600">{activity.desc}</p>
              <div className="mt-3 flex items-center justify-between">
                <div className="text-sm text-gray-500">{activity.address}</div>
                <div className="text-sm font-medium text-gray-700">
                  {activity.minutes} minutes
                </div>
              </div>
              <div className="mt-3 flex gap-2 justify-end">
                <button onClick={(e) => handleEditClick(e, activity)} title="Edit">
                  <svg
                    className="w-[28px] h-[28px] text-yellow-600"
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="1"
                      d="m14.304 4.844 2.852 2.852M7 7H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-4.5m2.409-9.91a2.017 2.017 0 0 1 0 2.853l-6.844 6.844L8 14l.713-3.565 6.844-6.844a2.015 2.015 0 0 1 2.852 0Z"
                    />
                  </svg>
                </button>
                <button onClick={(e) => handleDelete(e, activity)} title="Delete">
                  <svg
                    className="w-[28px] h-[28px] text-red-600"
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="1"
                      d="M5 7h14m-9 3v8m4-8v8M10 3h4a1 1 0 0 1 1 1v3H9V4a1 1 0 0 1 1-1ZM6 7h12v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V7Z"
                    />
                  </svg>
                </button>
                <button
                  onClick={(e) => handleAddToSchedule(e, activity)}
                  title="Add to schedule"
                >
                  <svg
                    className="w-[28px] h-[28px] text-green-600"
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <path
                      fill="currentColor"
                      d="M4 9.05H3v2h1v-2Zm16 2h1v-2h-1v2ZM10 14a1 1 0 1 0 0 2v-2Zm4 2a1 1 0 1 0 0-2v2Zm-3 1a1 1 0 1 0 2 0h-2Zm2-4a1 1 0 1 0-2 0h2Zm-2-5.95a1 1 0 1 0 2 0h-2Zm2-3a1 1 0 1 0-2 0h2Zm-7 3a1 1 0 0 0 2 0H6Zm2-3a1 1 0 1 0-2 0h2Zm8 3a1 1 0 1 0 2 0h-2Zm2-3a1 1 0 1 0-2 0h2Zm-13 3h14v-2H5v2Zm14 0v12h2v-12h-2Zm0 12H5v2h14v-2Zm-14 0v-12H3v12h2Zm0 0H3a2 2 0 0 0 2 2v-2Zm14 0v2a2 2 0 0 0 2-2h-2Zm0-12h2a2 2 0 0 0-2-2v2Zm-14-2a2 2 0 0 0-2 2h2v-2Zm-1 6h16v-2H4v2ZM10 16h4v-2h-4v2Zm3 1v-4h-2v4h2Zm0-9.95v-3h-2v3h2Zm-5 0v-3H6v3h2Zm10 0v-3h-2v3h2Z"
                    />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
      <Dialog
        open={isModalOpen}
        onClose={setIsModalOpen}
        className="relative z-10"
      >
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
              <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left">
                  <DialogTitle
                    as="h3"
                    className="text-base font-semibold text-gray-900"
                  >
                    {selectedActivity ? 'Edit' : 'New'}
                  </DialogTitle>
                  <div className="mt-2">
                    <ActivityForm
                      initialData={selectedActivity}
                      onSubmit={handleSave}
                    />
                  </div>
                </div>
              </div>
            </DialogPanel>
          </div>
        </div>
      </Dialog>
    </div>
  );
};

export default ActivityList;
