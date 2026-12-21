# Setting up Thread Exam in a Windows computer lab

The teacher's computer runs the program. Student computers install nothing:
they open a web page. Everything stays inside the school network, and all
records are saved only on the teacher's computer, in `data.json`.

## What you need

- Every computer on the same school network (same Wi-Fi or same lab switch).
- Teacher's computer: Windows 10 or 11.
- Student computers: Microsoft Edge or Google Chrome (any version from the last
  few years). Internet Explorer does not work.

## A. Teacher's computer (once)

1. **Install Python.** Go to https://www.python.org/downloads/ and click
   *Download Python*. Run the installer, and on its first screen **tick
   "Add python.exe to PATH"**, then click *Install Now*.
2. **Copy the program.** Copy the whole `thread-exam` folder to the teacher's
   computer, for example to `C:\ThreadExam`. Keep all the files together.
3. **Start it.** Double-click **`Start Thread Exam.bat`** in that folder. A black
   window opens:

   ```
   Thread Exam is running.
     Teacher (this computer): http://localhost:4321/
     Students:                http://192.168.1.20:4321/exam.html
   ```

   Write down the **Students** address. Your numbers will be different.
4. **Allow it through the firewall.** The first time, Windows asks
   *"Windows Defender Firewall has blocked some features of this app"*. Tick
   **Private networks** (and **Domain networks** if shown), then click
   **Allow access**. If you click Cancel here, students cannot connect: see
   *Problems* below.
5. **Open the teacher dashboard.** In Edge or Chrome on the teacher's computer,
   go to `http://localhost:4321/`. The dashboard opens only on this computer.

Tip: right-click `Start Thread Exam.bat` → *Send to* → *Desktop (create shortcut)*
to start it from the desktop next time.

## B. Student computers (once)

Nothing to install. On each student computer:

1. Open Edge or Chrome and type the **Students** address from step A3,
   for example `http://192.168.1.20:4321/exam.html`.
2. Make it easy for next time: right-click the desktop → *New* → *Shortcut* →
   paste the address → *Next* → name it **Thread Exam** → *Finish*.

## C. On exam day

1. Teacher: double-click `Start Thread Exam.bat` and **keep the black window
   open** until the exam is over. Closing it stops the exam for everyone.
2. Teacher: in the dashboard, *Examinations* → open your exam → **Open lobby**.
3. Students: open the Thread Exam shortcut, click the exam, type their full
   name, and press **Join**. They wait in the lobby.
4. Teacher: when everyone is in, press **Start** on the exam or on the
   *Computer Lab* page. Every computer starts at the same moment.
5. The clock runs on every screen, and answers are sent automatically when time
   is up. Press **End** to finish early for everyone.
6. Results are in *Results & Reports*. Export them to Excel from there.

## Keeping the records safe

All records are in `data.json` inside the program folder on the teacher's
computer. Copy that file to a USB stick or another drive after each exam.
Don't delete it: deleting it removes every exam and result.

## Problems

**Students see "This site can't be reached".**
- Check the address: the teacher's computer may have a new address after a
  restart. Look at the black window, or the address under *Server running* in
  the dashboard, and use that one. To stop it changing, ask your IT person to
  give the teacher's computer a fixed (reserved) IP address.
- Check the black window is still open on the teacher's computer.
- The firewall is blocking it. On the teacher's computer, open *Windows
  PowerShell* as administrator (Start → type PowerShell → right-click → *Run as
  administrator*) and run:

  ```powershell
  New-NetFirewallRule -DisplayName "Thread Exam" -Direction Inbound -Protocol TCP -LocalPort 4321 -Action Allow -Profile Private,Domain
  ```

- Windows may treat the network as *Public*, which blocks it. Open
  *Settings → Network & internet → (your network) → Properties* and choose
  **Private network**.

**The black window says "Python is not installed".** Do step A1 again, and make
sure "Add python.exe to PATH" is ticked.

**The black window opens and closes, or says the address is already in use.**
Thread Exam is already running in another window. Close the extra one.
