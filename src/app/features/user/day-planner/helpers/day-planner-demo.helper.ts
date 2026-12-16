// ========================================
// ACADEMIC DEMO DURATION PROVENANCE
// ========================================

interface DemoMetadata {
  detailsJson?: string | null;
}

interface DemoDurationSource {
  event: { descriptionEn?: string | null };
  session?: DemoMetadata | null;
  package?: DemoMetadata | null;
  configuration?: DemoMetadata | null;
}

export function hasDemoDuration(source: DemoDurationSource): boolean {
  if ([source.session, source.package, source.configuration].some(hasDurationMarker)) return true;

  // Activity results do not include configuration metadata. The existing
  // bilingual SQL disclosure is the fallback for those scheduled durations.
  const description = source.event.descriptionEn ?? '';
  return /simulated scheduled duration:|six-hour demo full-day allocation/i.test(description);
}

// ========================================
// METADATA READING
// ========================================

function hasDurationMarker(source: DemoMetadata | null | undefined): boolean {
  if (!source?.detailsJson) return false;

  try {
    const value: unknown = JSON.parse(source.detailsJson);
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;

    const metadata = value as Record<string, unknown>;
    const duration = metadata['demo_duration_minutes'];
    return (
      (typeof duration === 'number' && Number.isFinite(duration) && duration > 0) ||
      metadata['demo_generated'] === true
    );
  } catch {
    return false;
  }
}
