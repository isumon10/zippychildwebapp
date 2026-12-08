import { useEffect, useMemo, useState } from 'react';
import { useContent } from '../context/ContentContext';
import { Language, StoryTopic, TopicLabel, resolveTopicLabel } from '../types/book';
import { apiUrl } from '../utils/api';

interface StoryTopicsApiResponse {
  allLabel?: TopicLabel;
  topics?: StoryTopic[];
}

export function useStoryTopics(language: Language, fallbackAllLabel: string) {
  const { publishedBooks } = useContent();
  const [topics, setTopics] = useState<StoryTopic[]>([]);
  const [backendAllLabel, setBackendAllLabel] = useState<TopicLabel | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadTopics() {
      try {
        const res = await fetch(apiUrl('/api/story-topics'), { signal: controller.signal });
        if (!res.ok) {
          setTopics([]);
          setBackendAllLabel(null);
          return;
        }
        const payload = (await res.json()) as StoryTopicsApiResponse | StoryTopic[];
        const data = Array.isArray(payload) ? null : payload;
        setTopics(Array.isArray(payload) ? payload : Array.isArray(data?.topics) ? data.topics : []);
        if (data?.allLabel) {
          setBackendAllLabel(data.allLabel);
        } else {
          setBackendAllLabel(null);
        }
      } catch {
        if (!controller.signal.aborted) {
          setTopics([]);
          setBackendAllLabel(null);
        }
      }
    }

    loadTopics();
    return () => controller.abort();
  }, []);

  const activeTopics = useMemo(
    () =>
      topics.filter((topic) =>
        publishedBooks.some(
          (book) =>
            book.topics.includes(topic.id) || Boolean(topic.bookSlugs?.includes(book.slug))
        )
      ),
    [topics, publishedBooks]
  );

  const allTopicsLabel = backendAllLabel
    ? resolveTopicLabel(backendAllLabel, language)
    : fallbackAllLabel;

  return {
    allTopicsLabel,
    allConfiguredTopics: topics,
    activeTopics,
  };
}
