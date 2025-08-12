import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';

function TaskList() {
  const { projectId } = useParams();
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/tasks/project/${projectId}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        });
        setTasks(res.data);
      } catch (error) {
        console.error(error.response.data);
      }
    };
    fetchTasks();
  }, [projectId]);

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">Tasks</h2>
      <ul className="space-y-2">
        {tasks.map((task) => (
          <li key={task.id} className="border p-4 rounded">
            <h4 className="font-bold">{task.title}</h4>
            <p>{task.description}</p>
            <p>Status: {task.status}</p>
            <p>Assignee: {task.assignee?.username} ({task.assignee?.expertise})</p>
            <p>Due: {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'N/A'}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default TaskList;