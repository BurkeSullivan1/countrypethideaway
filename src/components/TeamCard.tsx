import fs from "node:fs";
import path from "node:path";
import Image from "next/image";
import { Award, HeartPulse } from "lucide-react";
import type { TeamMember } from "@/lib/team";

const photoDir = path.join(process.cwd(), "public", "images", "Staff");

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function TeamCard({
  member,
  featured = false,
}: {
  member: TeamMember;
  featured?: boolean;
}) {
  // Pages are rendered at build time, so a newly added photo appears on the
  // next build without any code change.
  const hasPhoto = fs.existsSync(path.join(photoDir, member.photo));
  return (
    <article className={featured ? "team-card owner-card" : "team-card"}>
      <div className="team-photo">
        {hasPhoto ? (
          <Image
            src={`/images/Staff/${member.photo}`}
            alt={member.alt ?? `${member.name}, ${member.role}`}
            fill
            sizes={
              featured
                ? "(min-width: 1100px) 300px, (min-width: 600px) 40vw, 90vw"
                : "(min-width: 1100px) 280px, (min-width: 860px) 30vw, (min-width: 600px) 45vw, 90vw"
            }
            style={{
              objectFit: "cover",
              objectPosition: member.focus ?? "center",
            }}
          />
        ) : (
          <span className="team-initials" aria-hidden="true">
            {initials(member.name)}
          </span>
        )}
      </div>
      <div className="team-card-body">
        <p className="eyebrow">{member.role}</p>
        <h3>{member.name}</h3>
        {member.since ? (
          <p className="team-since">With us since {member.since}</p>
        ) : null}
        {member.bio ? <p>{member.bio}</p> : null}
        {member.cprCertified ? (
          <p className="team-badge">
            <HeartPulse size={15} aria-hidden="true" />
            Pet First Aid &amp; CPR Certified
          </p>
        ) : null}
        {member.qualifications?.map((qualification) => (
          <p className="team-badge" key={qualification}>
            <Award size={15} aria-hidden="true" />
            {qualification}
          </p>
        ))}
      </div>
    </article>
  );
}
