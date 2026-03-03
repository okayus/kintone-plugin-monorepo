import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import React, { useState } from 'react';

interface CopyButtonProps {
  onClick: () => Promise<void>;
  label: string;
}

const CopyButton: React.FC<CopyButtonProps> = ({ onClick, label }) => {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    try {
      await onClick();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      variant="contained"
      color="primary"
      onClick={handleClick}
      disabled={loading}
      startIcon={loading ? <CircularProgress size={20} /> : <ContentCopyIcon />}
    >
      {label}
    </Button>
  );
};

export default CopyButton;
