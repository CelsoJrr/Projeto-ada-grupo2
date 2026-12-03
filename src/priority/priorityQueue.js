function createPriorityQueue(compare) {
  const items = [];

  function enqueue(item) {
    let index = items.length;

    // O comparador retorna um número positivo quando o novo item deve sair depois.
    while (index > 0 && compare(item, items[index - 1]) > 0) {
      index -= 1;
    }

    items.splice(index, 0, item);
  }

  function dequeue() {
    return isEmpty() ? null : items.pop();
  }

  function peek() {
    return isEmpty() ? null : items[items.length - 1];
  }

  function size() {
    return items.length;
  }

  function isEmpty() {
    return items.length === 0;
  }

  function toArray() {
    return items.slice().reverse();
  }

  return { enqueue, dequeue, peek, size, isEmpty, toArray };
}

module.exports = { createPriorityQueue };
