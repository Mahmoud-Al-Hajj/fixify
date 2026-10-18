// The whole suite runs in a zone far from both Beirut and UTC, so code that
// lets the device's zone into a wall-clock time fails a test. Set here, before
// any worker starts: a test assigning process.env.TZ only changes Jest's copy.
export default function globalSetup(): void {
  process.env.TZ = 'Pacific/Kiritimati';
}
