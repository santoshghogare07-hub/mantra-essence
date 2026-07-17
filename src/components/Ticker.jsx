import React from 'react';
import '../Ticker.css';

const Ticker = ({ data }) => {
    const colors = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#AF19FF'];
    return (
        <div className="ticker-wrap">
            <div className="ticker-move">
                {data.map((item, index) => (
                    <div className="ticker-item" key={item} style={{ color: colors[index % colors.length] }}>
                        {item}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default Ticker;
