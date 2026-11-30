// Reads a dot path like "service.name" from an object.
export const getPath = (obj, path) => path.split('.').reduce((o, k) => o?.[k], obj);

// Unique top-level directories of the changed files.
export const changedDirs = (filenames) =>
  new Set(filenames.filter((f) => f.includes('/')).map((f) => f.slice(0, f.indexOf('/'))));

// [name, outputValue] pairs that can be selected.
// List mode: each array item, named by its `filterBy` field; outputs the item.
// Slice mode: the value at `filterBy` (array, object keys or single string); outputs the name.
export function candidates(list, filterBy, isSlice) {
  if (!isSlice) {
    if (!Array.isArray(list)) throw new Error('list must be a JSON array when is_slice is false');
    return list.map((item) => [String(getPath(item, filterBy)), item]);
  }

  const selected = getPath(list, filterBy);
  if (selected === undefined || selected === null) {
    throw new Error(`filter_by key '${filterBy}' not found in list`);
  }
  const names = Array.isArray(selected)
    ? selected
    : typeof selected === 'object' ? Object.keys(selected) : [selected];
  return names.map((name) => [String(name), name]);
}

// Detects "<number>/merge" refs (pull_request events) and returns the PR number.
export function prNumberFromRef(ref) {
  const match = /^(\d+)\/merge$/.exec(ref);
  return match ? Number(match[1]) : null;
}
