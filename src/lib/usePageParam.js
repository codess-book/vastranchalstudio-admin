import { useSearchParams } from 'react-router';

/**
 * The page number kept in the address (?page=3), so refresh and Back keep
 * your place. Going to another page scrolls back to the top of the list.
 * Filters should drop "page" when they change, so a new search starts at 1.
 */
export function usePageParam() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const setPage = (next) => {
    setParams((prev) => {
      const copy = new URLSearchParams(prev);
      if (next > 1) copy.set('page', String(next));
      else copy.delete('page');
      return copy;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  return [page, setPage];
}
