import profile from '../../data/profile';

export default function Prompt({ place, program }: { place?: string; program?: string }) {
  if (program) return <span className="prompt">{program}</span>;
  return (
    <span className="prompt">
      <span className="prompt-host">
        {profile.user}@{profile.host}:
      </span>
      {place}$
    </span>
  );
}
