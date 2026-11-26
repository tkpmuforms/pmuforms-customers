import { useNavigate } from "react-router-dom";
import Navbar from "../../layout/public/Navbar";
import { TERMS_OF_SERVICE } from "../../legal/legalContent";
import LegalDocumentView from "../../legal/LegalDocumentView";
import "./index.scss";

const TermsAndAgreement = () => {
  const navigate = useNavigate();
  const handleCreateNewClick = () => {
    navigate(-1);
  };

  return (
    <>
      <Navbar CreatenewClick={handleCreateNewClick} />
      <div className="terms-agreement-container">
        <LegalDocumentView doc={TERMS_OF_SERVICE} />
      </div>
    </>
  );
};

export default TermsAndAgreement;
