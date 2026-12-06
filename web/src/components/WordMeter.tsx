export default function WordMeter({ count }: { count: number }) {
  const tone =
    count >= 65 && count <= 110
      ? "ok"
      : count >= 111 && count <= 130
        ? "warn"
        : "bad";
  return (
    <span className={`word-meter ${tone}`} data-testid="word-meter">
      {count} words
    </span>
  );
}
