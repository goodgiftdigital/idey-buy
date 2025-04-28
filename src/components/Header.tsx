
import { Tv } from "lucide-react";

const Header = () => {
  return (
    <header className="bg-gradient-to-r from-btv-dark-purple to-btv-purple p-6 shadow-md">
      <div className="container flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Tv size={32} className="text-white" />
          <div>
            <h1 className="text-2xl font-bold text-white">BTV Ad Scribe</h1>
            <p className="text-sm text-btv-light-purple">Create compelling TV advertisements quickly</p>
          </div>
        </div>
        <div className="hidden md:block">
          <p className="text-white text-sm">Streamlining the ad creation process</p>
        </div>
      </div>
    </header>
  );
};

export default Header;
