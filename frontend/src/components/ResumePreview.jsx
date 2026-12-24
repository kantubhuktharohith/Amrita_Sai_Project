import { Mail, Phone, MapPin, Globe, Linkedin, Github } from "lucide-react";

const SectionHeading = ({ title, template, accentColor }) => {
  if (template === "modern") {
    return (
      <div className="mb-2 flex items-center gap-2">
        <span
          className="inline-block h-3.5 w-1 rounded-full"
          style={{ backgroundColor: accentColor }}
        />
        <h2
          className="text-[11.5px] font-semibold uppercase tracking-wider"
          style={{ color: accentColor }}
        >
          {title}
        </h2>
        <div className="h-px flex-1 bg-slate-200" />
      </div>
    );
  }

  if (template === "minimal") {
    return (
      <h2 className="mb-1.5 border-b border-slate-300 pb-0.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-800">
        {title}
      </h2>
    );
  }

  // classic
  return (
    <h2
      className="mb-1.5 border-b-2 pb-0.5 text-[11.5px] font-semibold uppercase tracking-wider"
      style={{ color: accentColor, borderColor: accentColor }}
    >
      {title}
    </h2>
  );
};

const ResumePreview = ({ resume }) => {
  const {
    template = "classic",
    accentColor = "#15803d",
    personal = {},
    summary = "",
    education = [],
    skills = {},
    projects = [],
    experience = [],
    certifications = [],
  } = resume;

  const hasEducation = education.some(
    (e) => e.institution?.trim() || e.degree?.trim(),
  );
  const hasProjects = projects.some((p) => p.title?.trim());
  const hasExperience = experience.some(
    (e) => e.role?.trim() || e.company?.trim(),
  );
  const hasCertifications = certifications.some((c) => c.title?.trim());

  const skillGroups = [
    { label: "Languages", items: skills.languages || [] },
    { label: "Frameworks & Databases", items: skills.frameworks || [] },
    { label: "Core CS", items: skills.core || [] },
    { label: "Developer Tools", items: skills.tools || [] },
  ].filter((g) => g.items.length > 0);

  const contactItems = [
    personal.email && { icon: Mail, value: personal.email },
    personal.phone && { icon: Phone, value: personal.phone },
    personal.location && { icon: MapPin, value: personal.location },
    personal.linkedin && { icon: Linkedin, value: personal.linkedin },
    personal.github && { icon: Github, value: personal.github },
    personal.portfolio && { icon: Globe, value: personal.portfolio },
  ].filter(Boolean);

  return (
    <div
      id="resume-print-sheet"
      className="mx-auto w-full max-w-[794px] bg-white text-slate-900 shadow-lg ring-1 ring-slate-200 print:shadow-none print:ring-0"
      style={{
        minHeight: "1123px",
        fontFamily:
          template === "minimal"
            ? '"Inter", system-ui, sans-serif'
            : 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {/* Header */}
      {template === "modern" ? (
        <div
          className="px-8 py-6 text-white"
          style={{ backgroundColor: accentColor }}
        >
          <h1 className="text-2xl font-semibold tracking-tight">
            {personal.fullName?.trim() || "Your Full Name"}
          </h1>
          {personal.headline?.trim() && (
            <p className="mt-0.5 text-xs font-medium text-white/90">
              {personal.headline}
            </p>
          )}
          {contactItems.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10.5px] text-white/90">
              {contactItems.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <span key={idx} className="inline-flex items-center gap-1">
                    <Icon className="h-3 w-3 shrink-0" />
                    <span>{item.value}</span>
                  </span>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div
          className={`px-8 pt-7 pb-3 ${
            template === "classic" ? "text-center" : "text-left"
          }`}
        >
          <h1
            className="text-[24px] font-semibold tracking-tight"
            style={{ color: template === "classic" ? accentColor : "#0f172a" }}
          >
            {personal.fullName?.trim() || "Your Full Name"}
          </h1>
          {personal.headline?.trim() && (
            <p className="mt-0.5 text-xs font-medium text-slate-600">
              {personal.headline}
            </p>
          )}
          {contactItems.length > 0 && (
            <div
              className={`mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-slate-600 ${
                template === "classic" ? "justify-center" : "justify-start"
              }`}
            >
              {contactItems.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <span key={idx} className="inline-flex items-center gap-1">
                    <Icon className="h-3 w-3 shrink-0 text-slate-500" />
                    <span>{item.value}</span>
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Body */}
      <div className="space-y-4 px-8 py-4 text-[11px] leading-[1.45] text-slate-800">
        {/* Summary */}
        {summary?.trim() && (
          <section>
            <SectionHeading
              title="Professional Summary"
              template={template}
              accentColor={accentColor}
            />
            <p className="text-slate-700 whitespace-pre-line">
              {summary.trim()}
            </p>
          </section>
        )}

        {/* Education */}
        {hasEducation && (
          <section>
            <SectionHeading
              title="Education"
              template={template}
              accentColor={accentColor}
            />
            <div className="space-y-2">
              {education
                .filter((e) => e.institution?.trim() || e.degree?.trim())
                .map((edu) => (
                  <div key={edu.id}>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-bold text-slate-900">
                        {edu.institution || "Institution"}
                      </span>
                      <span className="shrink-0 text-[10.5px] font-medium text-slate-600">
                        {edu.duration}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2 text-slate-700">
                      <span className="italic">{edu.degree}</span>
                      {edu.score && (
                        <span className="shrink-0 font-semibold text-slate-800">
                          {edu.score}
                        </span>
                      )}
                    </div>
                    {edu.coursework?.trim() && (
                      <p className="mt-0.5 text-[10.5px] text-slate-600">
                        <span className="font-semibold text-slate-700">
                          Relevant Coursework:
                        </span>{" "}
                        {edu.coursework}
                      </p>
                    )}
                  </div>
                ))}
            </div>
          </section>
        )}

        {/* Skills */}
        {skillGroups.length > 0 && (
          <section>
            <SectionHeading
              title="Technical Skills"
              template={template}
              accentColor={accentColor}
            />
            <div className="space-y-1">
              {skillGroups.map((group) => (
                <div key={group.label} className="text-[11px]">
                  <span className="font-bold text-slate-900">
                    {group.label}:{" "}
                  </span>
                  <span className="text-slate-700">
                    {group.items.join(", ")}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Experience */}
        {hasExperience && (
          <section>
            <SectionHeading
              title="Experience"
              template={template}
              accentColor={accentColor}
            />
            <div className="space-y-2.5">
              {experience
                .filter((e) => e.role?.trim() || e.company?.trim())
                .map((exp) => (
                  <div key={exp.id}>
                    <div className="flex items-baseline justify-between gap-2">
                      <div>
                        <span className="font-bold text-slate-900">
                          {exp.role || "Role"}
                        </span>
                        {exp.company && (
                          <span className="text-slate-700">
                            {" "}
                            — {exp.company}
                          </span>
                        )}
                      </div>
                      <span className="shrink-0 text-[10.5px] font-medium text-slate-600">
                        {exp.duration}
                      </span>
                    </div>
                    {exp.location && (
                      <div className="text-[10px] italic text-slate-500">
                        {exp.location}
                      </div>
                    )}
                    {(exp.bullets || []).some((b) => b.trim()) && (
                      <ul className="mt-1 list-disc space-y-0.5 pl-4 text-slate-700">
                        {exp.bullets
                          .filter((b) => b.trim())
                          .map((bullet, idx) => (
                            <li key={idx}>{bullet.trim()}</li>
                          ))}
                      </ul>
                    )}
                  </div>
                ))}
            </div>
          </section>
        )}

        {/* Projects */}
        {hasProjects && (
          <section>
            <SectionHeading
              title="Projects"
              template={template}
              accentColor={accentColor}
            />
            <div className="space-y-2.5">
              {projects
                .filter((p) => p.title?.trim())
                .map((proj) => (
                  <div key={proj.id}>
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="flex flex-wrap items-baseline gap-x-1.5">
                        <span className="font-bold text-slate-900">
                          {proj.title}
                        </span>
                        {proj.techStack && (
                          <span className="text-[10.5px] text-slate-600">
                            | <span className="italic">{proj.techStack}</span>
                          </span>
                        )}
                      </div>
                      <span className="shrink-0 text-[10.5px] font-medium text-slate-600">
                        {proj.duration}
                      </span>
                    </div>
                    {proj.link && (
                      <div
                        className="text-[10px] font-medium"
                        style={{ color: accentColor }}
                      >
                        {proj.link}
                      </div>
                    )}
                    {(proj.bullets || []).some((b) => b.trim()) && (
                      <ul className="mt-1 list-disc space-y-0.5 pl-4 text-slate-700">
                        {proj.bullets
                          .filter((b) => b.trim())
                          .map((bullet, idx) => (
                            <li key={idx}>{bullet.trim()}</li>
                          ))}
                      </ul>
                    )}
                  </div>
                ))}
            </div>
          </section>
        )}

        {/* Certifications & Achievements */}
        {hasCertifications && (
          <section>
            <SectionHeading
              title="Certifications & Achievements"
              template={template}
              accentColor={accentColor}
            />
            <ul className="space-y-1 text-slate-700">
              {certifications
                .filter((c) => c.title?.trim())
                .map((cert) => (
                  <li
                    key={cert.id}
                    className="flex items-baseline justify-between gap-2"
                  >
                    <span>
                      <span className="font-semibold text-slate-900">
                        {cert.title}
                      </span>
                      {cert.issuer && <span> — {cert.issuer}</span>}
                    </span>
                    {cert.year && (
                      <span className="shrink-0 text-[10.5px] text-slate-600">
                        {cert.year}
                      </span>
                    )}
                  </li>
                ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
};

export default ResumePreview;
