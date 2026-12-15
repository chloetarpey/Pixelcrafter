# Pixelcrafter

[**Download Pixelcrafter (.zip)**](https://github.com/chloetarpey/Pixelcrafter/archive/refs/heads/main.zip)

Play Pixelcrafter in your browser or host a room for friends on your Wi-Fi. Only the host needs to download the game and install Python.

## Start the game

1. [Install Python 3](https://www.python.org/downloads/) if you don't already have it. No extra packages or GitHub account are required.
2. Extract the ZIP. Open the folder containing `serve.py` and `index.html`.
3. Start the server using the instructions for your computer below.

### Windows

Click the folder's address bar in File Explorer, type `powershell`, and press Enter. Run this command in the window that opens.

```powershell
py -3 serve.py
```

If Windows doesn't recognize `py`, try `python serve.py`.

### macOS or Linux

Open Terminal in the extracted folder. On a Mac, you can type `cd ` with a trailing space, drag the folder into Terminal, and press Return. Then run this command.

```sh
python3 serve.py
```

## Play on this computer

Open **[http://127.0.0.1:8787](http://127.0.0.1:8787)** in your browser. Keep the terminal open while playing. Press **Ctrl+C** in the terminal to stop hosting.

Your browser stores saves locally. Use the same browser profile and address each time to see your saved worlds. Apple Music controls require macOS.

## Host a room on your Wi-Fi

1. Start the game as described above. Select **Online → Let friends on my wifi join**.
2. Send friends the address shown in the game, such as `http://192.168.1.25:8790`. Keep using the original address on the host computer. The `127.0.0.1` address always points to the device that opens it.
3. Select **Create private server**, choose your character, and enter the room. Share the six-character code with your friends.
4. Friends open the shared address in a browser, select **Online**, enter the code, and choose **Join**.

Use a trusted network. Sharing starts a game server on port `8790` across the host's network interfaces. The code protects entry to your room only. Avoid forwarding this port to the public internet.

If friends can't connect, check that everyone is on the same network, the host terminal is still open, and the shared address uses the host's Wi-Fi IP. Guest Wi-Fi can block connections between devices.
