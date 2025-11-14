import ColorSphere from "@/components/ColorSphere";
import PasswordGate from "@/components/PasswordGate";

const Index = () => {
  return (
    <PasswordGate>
      <ColorSphere />
    </PasswordGate>
  );
};

export default Index;
