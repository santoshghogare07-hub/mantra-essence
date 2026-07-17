import { useState, useEffect, useContext } from 'react';
import { AppContext } from '../AppContext';

const useTutorial = (tutorialId) => {
    const { currentUser } = useContext(AppContext);
    const [showTutorial, setShowTutorial] = useState(false);

    const tutorialKey = currentUser ? `${tutorialId}-${currentUser.id}` : null;

    useEffect(() => {
        if (!tutorialKey) return;

        const tutorialCompleted = localStorage.getItem(tutorialKey);
        const isMobile = window.innerWidth < 768;

        if (!tutorialCompleted && isMobile) {
            setShowTutorial(true);
        }
    }, [tutorialKey]);

    const handleTutorialComplete = () => {
        if (!tutorialKey) return;
        localStorage.setItem(tutorialKey, 'true');
        setShowTutorial(false);
    };

    return [showTutorial, handleTutorialComplete];
};

export default useTutorial;
