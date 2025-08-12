import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';

function FeedbackForm() {
  const { projectId } = useParams();
  const [feedbacks, setFeedbacks] = useState([]);
  const [formData, setFormData] = useState({ rating: 1, comments: '', menteeId: '' });

  useEffect(() => {
    const fetchFeedbacks = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/feedback/project/${projectId}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        });
        setFeedbacks(res.data);
      } catch (error) {
        console.error(error.response.data);
      }
    };
    fetchFeedbacks();
  }, [projectId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(
        'http://localhost:5000/api/feedback',
        { ...formData, projectId },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      setFormData({ rating: 1, comments: '', menteeId: '' });
      const res = await axios.get(`http://localhost:5000/api/feedback/project/${projectId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      setFeedbacks(res.data);
    } catch (error) {
      console.error(error.response.data);
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">Feedback</h2>
      <form onSubmit={handleSubmit} className="space-y-4 mb-4">
        <input
          type="number"
          min="1"
          max="5"
          value={formData.rating}
          onChange={(e) => setFormData({ ...formData, rating: e.target.value })}
          className="w-full p-2 border rounded"
          placeholder="Rating (1-5)"
        />
        <textarea
          value={formData.comments}
          onChange={(e) => setFormData({ ...formData, comments: e.target.value })}
          className="w-full p-2 border rounded"
          placeholder="Comments"
        />
        <input
          type="text"
          value={formData.menteeId}
          onChange={(e) => setFormData({ ...formData, menteeId: e.target.value })}
          className="w-full p-2 border rounded"
          placeholder="Mentee ID"
        />
        <button type="submit" className="w-full bg-blue-500 text-white p-2 rounded">
          Submit Feedback
        </button>
      </form>
      <h3 className="text-xl mb-2">Previous Feedback</h3>
      <ul className="space-y-2">
        {feedbacks.map((fb) => (
          <li key={fb.id} className="border p-4 rounded">
            <p>Rating: {fb.rating}</p>
            <p>Comments: {fb.comments}</p>
            <p>Mentor: {fb.mentor?.username} ({fb.mentor?.expertise})</p>
            <p>Mentee: {fb.mentee?.username} ({fb.mentee?.expertise})</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default FeedbackForm;