import { useNavigate } from "react-router-dom";
import Navbar from "../../layout/public/Navbar";
import { PRIVACY_POLICY } from "../../legal/legalContent";
import LegalDocumentView from "../../legal/LegalDocumentView";
import "./privacyPolicy.scss";

const PrivacyPolicy = () => {
  const navigate = useNavigate();
  const handleCreateNewClick = () => {
    navigate(-1);
  };

  return (
    <>
      <Navbar CreatenewClick={handleCreateNewClick} />
      <div className="privacy-policy">
        <LegalDocumentView doc={PRIVACY_POLICY} />
      </div>
    </>
  );
};

export default PrivacyPolicy;
