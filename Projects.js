import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';

function ProjectList() {
  const [projects, setProjects] = useState([]);

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/projects', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        });
        setProjects(res.data);
      } catch (error) {
        console.error(error.response.data);
      }
    };
    fetchProjects();
  }, []);

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">Projects</h2>
      <ul className="space-y-2">
        {projects.map((project) => (
          <li key={project.id} className="border p-4 rounded">
            <h4 className="font-bold">{project.title}</h4>
            <p>{project.description}</p>
            <p>Status: {project.status}</p>
            <p>Mentor: {project.mentor?.username} ({project.mentor?.expertise})</p>
            <p>Mentees: {project.mentees?.map(m => m.username).join(', ')}</p>
            <Link to={`/tasks/${project.id}`} className="text-blue-500">View Tasks</Link>
            <Link to={`/messages/${project.mentorId}`} className="text-blue-500 ml-4">Message Mentor</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default ProjectList;