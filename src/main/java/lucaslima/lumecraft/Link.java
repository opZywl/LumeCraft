package lucaslima.lumecraft;

import java.io.IOException;
import java.net.*;
import java.nio.charset.StandardCharsets;

final class Link implements Runnable {
    volatile float aspect = 16f/9f;
    volatile long frameTime;
    volatile State state = new State("LC1 0 0.5 0.5 0.22 1 28 0");

    static final class State {
        final float x,y,radius,brightness,range;
        final boolean on,markers;
        final long received = System.nanoTime();

        State(String msg) {
            String[] p = msg.split(" ");
            if (p.length!=8 || !"LC1".equals(p[0])) throw new IllegalArgumentException();
            on="1".equals(p[1]); markers="1".equals(p[7]);
            x=value(p[2],-.5f,1.5f); y=value(p[3],-.5f,1.5f);
            radius=value(p[4],.08f,.48f); brightness=value(p[5],.15f,2f); range=value(p[6],3,64);
        }
        private float value(String v,float min,float max) {
            float n=Float.parseFloat(v);
            if(!Float.isFinite(n)) throw new IllegalArgumentException();
            return Math.max(min,Math.min(max,n));
        }
    }

    @Override public void run() {
        while(!Thread.currentThread().isInterrupted()) {
            try {
                InetAddress local=InetAddress.getByName("127.0.0.1");
                try(DatagramSocket socket=new DatagramSocket(0,local)) {
                    socket.connect(local,18441);
                    socket.setSoTimeout(300);
                    byte[] buffer=new byte[256];
                    long next=0;
                    while(!Thread.currentThread().isInterrupted()) {
                        long now=System.nanoTime();
                        if(now>=next) {
                            String playing=frameTime!=0 && now-frameTime<1200000000L ? "1":"0";
                            byte[] hello=("LUME1 "+aspect+" "+playing).getBytes(StandardCharsets.US_ASCII);
                            socket.send(new DatagramPacket(hello,hello.length));
                            next=now+550000000L;
                        }
                        DatagramPacket packet=new DatagramPacket(buffer,buffer.length);
                        try {
                            socket.receive(packet);
                            state=new State(new String(buffer,0,packet.getLength(),StandardCharsets.US_ASCII));
                        } catch(SocketTimeoutException | IllegalArgumentException ignored) {}
                    }
                }
            } catch(IOException ignored) {
                try { Thread.sleep(850); } catch(InterruptedException done) {return;}
            }
        }
    }
}
