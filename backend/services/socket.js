module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);

    socket.on('join_stream', (data) => {
      // join stream logic
      console.log(`User joining stream`, data);
    });

    socket.on('request_room_lock', (data) => {
      // handle locking
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.id}`);
    });
  });
};
