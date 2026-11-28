import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { ErrorMessage } from './UI.jsx';

// За автор без слика се прикажува иницијалот, а за останатите се вчитува само малата верзија.
export function AuthorAvatar({ author }) {
  return author?.hasAvatar ? (
    <img
      className="avatar small profile-photo"
      alt=""
      src={`${import.meta.env.VITE_API_URL || ''}/api/users/${author._id}/avatar`}
    />
  ) : (
    <span className="avatar small">{author?.name?.[0] || '?'}</span>
  );
}

// Една избрана фотографија се испраќа во едно барање, а полето може повторно да ја избере истата датотека.
export function PhotoInput({ onUpload, label }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function choose(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    if (file.size > 5 * 1024 * 1024) return setError('Избери слика до 5 MiB.');
    setBusy(true);
    try {
      await onUpload(file);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <label>
        {label} · JPEG, PNG, WebP до 5 MiB
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={busy}
          onChange={choose}
        />
      </label>
      {busy && <p role="status">Се прикачува…</p>}
      <ErrorMessage>{error}</ErrorMessage>
    </div>
  );
}

export function TripPhotos({ id, edit }) {
  const path = '/trips/' + id + '/photos';
  const [photos, setPhotos] = useState(null);
  const [error, setError] = useState('');
  // Галеријата се вчитува посебно од планот за сликите да не патуваат со секој список.
  useEffect(() => {
    const controller = new AbortController();
    api(path, { signal: controller.signal })
      .then(setPhotos)
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message);
      });
    return () => controller.abort();
  }, [path]);
  async function upload(file) {
    await api(path, { method: 'POST', body: file });
    setPhotos(await api(path));
  }
  async function remove(id) {
    try {
      await api(path + '/' + id, { method: 'DELETE' });
      // По успешно бришење, filter ја отстранува само избраната слика од локалниот приказ.
      setPhotos((items) => items.filter((item) => item.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }
  if (!photos) return error ? <ErrorMessage>{error}</ErrorMessage> : null;
  if (!edit && !photos.length && !error) return null;
  return (
    <section className="panel">
      <h2>Фотографии од патувањето</h2>
      {edit && photos.length < 8 && <PhotoInput label="Додај фотографија" onUpload={upload} />}
      <ErrorMessage>{error}</ErrorMessage>
      <div className="trip-photos">
        {photos.map((photo, i) => (
          <figure key={photo.id}>
            <img src={photo.src} alt={'Фотографија од патувањето ' + (i + 1)} />
            {edit && (
              <button type="button" className="text-button" onClick={() => remove(photo.id)}>
                Отстрани фотографија {i + 1}
              </button>
            )}
          </figure>
        ))}
      </div>
    </section>
  );
}
