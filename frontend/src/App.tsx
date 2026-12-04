import { Background } from "./components/layout/Background";
import { AppShell } from "./components/layout/AppShell";
import { PrintView } from "./components/solver/PrintView";

export default function App() {
  return (
    <>
      <div className="relative min-h-dvh overflow-x-clip">
        <Background />
        <AppShell />
      </div>
      <PrintView />
    </>
  );
}
